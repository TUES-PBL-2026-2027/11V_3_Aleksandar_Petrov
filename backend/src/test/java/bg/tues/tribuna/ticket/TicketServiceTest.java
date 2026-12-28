package bg.tues.tribuna.ticket;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.ClubAccessGuard;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRole;
import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.ResourceNotFoundException;
import bg.tues.tribuna.match.Match;
import bg.tues.tribuna.match.MatchRepository;
import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.order.Order;
import bg.tues.tribuna.order.OrderStatus;
import bg.tues.tribuna.stadium.Block;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.Sector;
import bg.tues.tribuna.stadium.Stadium;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

    private static final Instant FIXED_NOW = Instant.parse("2026-12-22T18:00:00Z");

    @Mock
    private TicketRepository ticketRepository;
    @Mock
    private ClubAccessGuard clubAccessGuard;
    @Mock
    private MatchRepository matchRepository;
    @Mock
    private AuthenticatedUser actor;

    private TicketService ticketService;
    private QrCodeGenerator qrCodeGenerator;

    @BeforeEach
    void setUp() {
        Clock fixedClock = Clock.fixed(FIXED_NOW, ZoneOffset.UTC);
        ticketService = new TicketService(ticketRepository, matchRepository, clubAccessGuard, fixedClock);
        qrCodeGenerator = new QrCodeGenerator();
    }

    @Test
    void qrCodeGeneratorProducesUniqueMatchPrefixedTokens() {
        Set<String> codes = new HashSet<>();
        for (int i = 0; i < 200; i++) {
            String code = qrCodeGenerator.generate(42L);
            assertThat(code).startsWith("TRB-42-");
            assertThat(code.length()).isEqualTo("TRB-42-".length() + 24);
            codes.add(code);
        }
        assertThat(codes).hasSize(200);
    }

    @Test
    void checkInMarksTicketCheckedIn() {
        Ticket ticket = createTicket("TRB-10-validtoken123456789012");
        stubMatchOfTicket("TRB-10-validtoken123456789012", ticket);
        when(ticketRepository.findByQrCode("TRB-10-validtoken123456789012")).thenReturn(Optional.of(ticket));
        when(ticketRepository.markCheckedIn("TRB-10-validtoken123456789012", FIXED_NOW)).thenAnswer(inv -> {
            markCheckedIn(ticket, FIXED_NOW);
            return 1;
        });

        TicketResponse response = ticketService.checkIn("TRB-10-validtoken123456789012", actor);

        assertThat(response.checkedIn()).isTrue();
        assertThat(response.checkedInAt()).isEqualTo(FIXED_NOW);
        assertThat(response.qrCode()).isEqualTo("TRB-10-validtoken123456789012");
        assertThat(response.sectorCode()).isEqualTo("A");
        verify(clubAccessGuard).requireClubAccess(actor, 5L);
    }

    @Test
    void checkInTwiceThrowsConflictException() {
        Ticket ticket = createTicket("TRB-10-usedtoken1234567890123");
        markCheckedIn(ticket, FIXED_NOW.minusSeconds(60));
        stubMatchOfTicket("TRB-10-usedtoken1234567890123", ticket);
        when(ticketRepository.markCheckedIn("TRB-10-usedtoken1234567890123", FIXED_NOW)).thenReturn(0);

        assertThatThrownBy(() -> ticketService.checkIn("TRB-10-usedtoken1234567890123", actor))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("already checked in");
    }

    @Test
    void checkInRejectsUnknownAndBlankQrCodes() {
        assertThatThrownBy(() -> ticketService.checkIn("   ", actor))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> ticketService.checkIn(null, actor))
                .isInstanceOf(DomainException.class);

        when(ticketRepository.findScopeByQrCode("TRB-99-missing")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> ticketService.checkIn("TRB-99-missing", actor))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void checkInIsClosedOnceTheMatchIsFinal() {
        for (MatchStatus status : new MatchStatus[] {MatchStatus.FINISHED, MatchStatus.CANCELLED}) {
            Ticket ticket = createTicket("TRB-10-latetoken1234567890123");
            ticket.getMatchSeat().getMatch().setStatus(status);
            stubMatchOfTicket("TRB-10-latetoken1234567890123", ticket);

            assertThatThrownBy(() -> ticketService.checkIn("TRB-10-latetoken1234567890123", actor))
                    .isInstanceOf(ConflictException.class)
                    .hasMessageContaining("closed");
        }
        verify(ticketRepository, never()).markCheckedIn("TRB-10-latetoken1234567890123", FIXED_NOW);
    }

    private void stubMatchOfTicket(String qrCode, Ticket ticket) {
        when(ticketRepository.findScopeByQrCode(qrCode)).thenReturn(Optional.of(new TicketScope(10L, 5L)));
        when(matchRepository.findByIdForShare(10L)).thenReturn(Optional.of(ticket.getMatchSeat().getMatch()));
    }

    private void markCheckedIn(Ticket ticket, Instant at) {
        ReflectionTestUtils.setField(ticket, "checkedIn", true);
        ReflectionTestUtils.setField(ticket, "checkedInAt", at);
    }

    private Ticket createTicket(String qrCode) {
        Club home = new Club("cska", "CSKA Sofia", "Sofia", 1, null);
        ReflectionTestUtils.setField(home, "id", 5L);
        Club away = new Club("levski", "Levski Sofia", "Sofia", 1, null);
        Stadium stadium = new Stadium(home, "armia", "Balgarska Armia", "Sofia", 100, "{}");
        Sector sector = new Sector(stadium, "A", "Sector A", new BigDecimal("25.00"), false, false);
        Seat seat = new Seat(new Block(sector, "A1", null, false, false), 1, 1);
        Match match = new Match(stadium, home, away, FIXED_NOW.plusSeconds(7200), MatchStatus.ON_SALE);
        ReflectionTestUtils.setField(match, "id", 10L);
        MatchSeat matchSeat = new MatchSeat(match, seat, new BigDecimal("25.00"));
        ReflectionTestUtils.setField(matchSeat, "id", 100L);
        User fan = new User("fan@tribuna.bg", "hash", "Fan User", UserRole.FAN, null);
        ReflectionTestUtils.setField(fan, "id", 1L);
        Order order = new Order(fan, match, new BigDecimal("25.00"), OrderStatus.PAID, FIXED_NOW);
        ReflectionTestUtils.setField(order, "id", 50L);
        Ticket ticket = new Ticket(order, matchSeat, qrCode);
        ReflectionTestUtils.setField(ticket, "id", 77L);
        return ticket;
    }
}
