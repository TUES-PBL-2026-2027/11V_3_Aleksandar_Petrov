package bg.tues.tribuna.booking;

import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRepository;
import bg.tues.tribuna.auth.UserRole;
import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.BookingConstants;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.ForbiddenException;
import bg.tues.tribuna.match.Match;
import bg.tues.tribuna.match.MatchRepository;
import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.match.MatchSeatRepository;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.match.SeatStatus;
import bg.tues.tribuna.order.Order;
import bg.tues.tribuna.order.OrderRepository;
import bg.tues.tribuna.order.OrderStatus;
import bg.tues.tribuna.stadium.Block;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.Sector;
import bg.tues.tribuna.stadium.Stadium;
import bg.tues.tribuna.ticket.QrCodeGenerator;
import bg.tues.tribuna.ticket.Ticket;
import bg.tues.tribuna.ticket.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Limit;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BookingServiceUnitTest {

    private static final Instant FIXED_NOW = Instant.parse("2026-12-22T18:00:00Z");

    @Mock
    private MatchRepository matchRepository;
    @Mock
    private MatchSeatRepository matchSeatRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private TicketRepository ticketRepository;
    @Mock
    private SeatStatusObserver observer;

    private BookingService bookingService;
    private User user;
    private User otherUser;
    private Match match;
    private MatchSeat matchSeat;

    @BeforeEach
    void setUp() {
        Clock fixedClock = Clock.fixed(FIXED_NOW, ZoneOffset.UTC);
        SeatStatusPublisher publisher = new SeatStatusPublisher(List.of(observer));
        bookingService = new BookingService(
                matchRepository,
                matchSeatRepository,
                userRepository,
                orderRepository,
                ticketRepository,
                new QrCodeGenerator(),
                publisher,
                fixedClock
        );

        Club home = new Club("cska", "CSKA Sofia", "Sofia", 1, null);
        Club away = new Club("levski", "Levski Sofia", "Sofia", 1, null);
        Stadium stadium = new Stadium(home, "armia", "Balgarska Armia", "Sofia", 100, "{}");
        Sector sector = new Sector(stadium, "A", "Sector A", new BigDecimal("25.00"), false, false);
        Seat seat = new Seat(new Block(sector, "A1", null, false, false), 1, 1);
        ReflectionTestUtils.setField(seat, "id", 1000L);

        match = new Match(stadium, home, away, FIXED_NOW.plus(Duration.ofHours(2)), MatchStatus.ON_SALE);
        ReflectionTestUtils.setField(match, "id", 10L);

        matchSeat = new MatchSeat(match, seat, new BigDecimal("25.00"));
        ReflectionTestUtils.setField(matchSeat, "id", 100L);
        // what acquireHold freezes; the current price moves on to prove the response ignores it
        ReflectionTestUtils.setField(matchSeat, "holdPrice", new BigDecimal("25.00"));

        user = new User("fan1@tribuna.bg", "hash", "Fan One", UserRole.FAN, null);
        ReflectionTestUtils.setField(user, "id", 1L);

        otherUser = new User("fan2@tribuna.bg", "hash", "Fan Two", UserRole.FAN, null);
        ReflectionTestUtils.setField(otherUser, "id", 2L);
    }

    @Test
    void holdSeatSucceedsAndNotifiesObserver() {
        when(matchRepository.findByIdForShare(10L)).thenReturn(Optional.of(match));
        when(userRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(user));
        when(matchSeatRepository.countByMatchIdAndHeldByUserIdAndStatusAndHoldExpiresAtAfter(
                10L, 1L, SeatStatus.HELD, FIXED_NOW)).thenReturn(0L);
        Instant expectedExpiry = FIXED_NOW.plus(Duration.ofMinutes(BookingConstants.HOLD_DURATION_MINUTES));
        when(matchSeatRepository.acquireHold(10L, 100L, user, expectedExpiry, FIXED_NOW)).thenReturn(1);
        when(matchSeatRepository.findById(100L)).thenReturn(Optional.of(matchSeat));

        ReflectionTestUtils.setField(matchSeat, "price", new BigDecimal("40.00"));

        HoldSeatResponse response = bookingService.holdSeat(10L, 100L, 1L);

        assertThat(response.status()).isEqualTo(SeatStatus.HELD);
        assertThat(response.holdExpiresAt()).isEqualTo(expectedExpiry);
        assertThat(response.price()).isEqualByComparingTo("25.00");

        ArgumentCaptor<SeatStatusEvent> eventCaptor = ArgumentCaptor.forClass(SeatStatusEvent.class);
        verify(observer).onSeatStatusChanged(eventCaptor.capture());
        assertThat(eventCaptor.getValue().status()).isEqualTo(SeatStatus.HELD);
        assertThat(eventCaptor.getValue().matchSeatId()).isEqualTo(100L);
        assertThat(eventCaptor.getValue().seatId()).isEqualTo(1000L);
    }

    @Test
    void holdSeatWhenAlreadyHeldThrowsConflictException() {
        when(matchRepository.findByIdForShare(10L)).thenReturn(Optional.of(match));
        when(userRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(user));
        when(matchSeatRepository.countByMatchIdAndHeldByUserIdAndStatusAndHoldExpiresAtAfter(
                10L, 1L, SeatStatus.HELD, FIXED_NOW)).thenReturn(0L);
        when(matchSeatRepository.acquireHold(eq(10L), eq(100L), eq(user), any(Instant.class), eq(FIXED_NOW)))
                .thenReturn(0);
        when(matchSeatRepository.findById(100L)).thenReturn(Optional.of(matchSeat));

        assertThatThrownBy(() -> bookingService.holdSeat(10L, 100L, 1L))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void holdSeatEnforcesMaxSixSeatsPerOrder() {
        when(matchRepository.findByIdForShare(10L)).thenReturn(Optional.of(match));
        when(userRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(user));
        when(matchSeatRepository.countByMatchIdAndHeldByUserIdAndStatusAndHoldExpiresAtAfter(
                10L, 1L, SeatStatus.HELD, FIXED_NOW)).thenReturn((long) BookingConstants.MAX_SEATS_PER_ORDER);

        assertThatThrownBy(() -> bookingService.holdSeat(10L, 100L, 1L))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("Maximum held seats");
    }

    @Test
    void releaseAnotherUsersHoldThrowsForbiddenException() {
        ReflectionTestUtils.setField(matchSeat, "status", SeatStatus.HELD);
        ReflectionTestUtils.setField(matchSeat, "heldByUser", otherUser);
        when(matchSeatRepository.releaseHold(10L, 100L, 1L)).thenReturn(0);
        when(matchSeatRepository.findById(100L)).thenReturn(Optional.of(matchSeat));

        assertThatThrownBy(() -> bookingService.releaseHold(10L, 100L, 1L))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void releaseOwnHoldPublishesFreeEvent() {
        when(matchSeatRepository.releaseHold(10L, 100L, 1L)).thenReturn(1);
        when(matchSeatRepository.findById(100L)).thenReturn(Optional.of(matchSeat));

        bookingService.releaseHold(10L, 100L, 1L);

        verify(observer).onSeatStatusChanged(new SeatStatusEvent(10L, 100L, 1000L, "A1-R1-N1", SeatStatus.FREE, null));
    }

    @Test
    void checkoutRejectsEmptyDuplicateAndExpiredHolds() {
        assertThatThrownBy(() -> bookingService.checkout(new CheckoutRequest(10L, List.of()), 1L))
                .isInstanceOf(DomainException.class);

        assertThatThrownBy(() -> bookingService.checkout(new CheckoutRequest(10L, List.of(100L, 100L)), 1L))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("Duplicate");

        when(matchRepository.findByIdForShare(10L)).thenReturn(Optional.of(match));
        when(userRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(user));
        when(matchSeatRepository.findById(100L)).thenReturn(Optional.of(matchSeat));
        when(matchSeatRepository.markSoldIfHeldBy(10L, 100L, 1L, FIXED_NOW)).thenReturn(0);

        assertThatThrownBy(() -> bookingService.checkout(new CheckoutRequest(10L, List.of(100L)), 1L))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("expired");
    }

    @Test
    void checkoutSellsSeatIssuesTicketAndPublishesSoldEvent() {
        when(matchRepository.findByIdForShare(10L)).thenReturn(Optional.of(match));
        when(userRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(user));
        when(matchSeatRepository.findById(100L)).thenReturn(Optional.of(matchSeat));
        when(matchSeatRepository.markSoldIfHeldBy(10L, 100L, 1L, FIXED_NOW)).thenReturn(1);
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            ReflectionTestUtils.setField(o, "id", 55L);
            return o;
        });
        when(ticketRepository.save(any(Ticket.class))).thenAnswer(inv -> {
            Ticket t = inv.getArgument(0);
            ReflectionTestUtils.setField(t, "id", 88L);
            return t;
        });

        OrderResponse response = bookingService.checkout(new CheckoutRequest(10L, List.of(100L)), 1L);

        assertThat(response.status()).isEqualTo(OrderStatus.PAID);
        assertThat(response.totalAmount()).isEqualByComparingTo("25.00");
        assertThat(response.createdAt()).isEqualTo(FIXED_NOW);
        assertThat(response.paidAt()).isEqualTo(FIXED_NOW);
        assertThat(response.tickets()).hasSize(1);
        assertThat(response.tickets().get(0).qrCode()).startsWith("TRB-10-");

        ArgumentCaptor<SeatStatusEvent> eventCaptor = ArgumentCaptor.forClass(SeatStatusEvent.class);
        verify(observer).onSeatStatusChanged(eventCaptor.capture());
        assertThat(eventCaptor.getValue().status()).isEqualTo(SeatStatus.SOLD);
    }

    @Test
    void holdAndCheckoutRejectMatchThatHasKickedOff() {
        ReflectionTestUtils.setField(match, "kickoffAt", FIXED_NOW);
        when(matchRepository.findByIdForShare(10L)).thenReturn(Optional.of(match));
        when(userRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> bookingService.holdSeat(10L, 100L, 1L))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("kicked off");
        assertThatThrownBy(() -> bookingService.checkout(new CheckoutRequest(10L, List.of(100L)), 1L))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("kicked off");
    }

    @Test
    void expireStaleHoldsReleasesExpiredSeatsAndPublishesFreeEvents() {
        when(matchSeatRepository.lockExpiredHolds(FIXED_NOW, Limit.of(BookingConstants.QUERY_CHUNK_SIZE))).thenReturn(List.of(matchSeat));
        when(matchSeatRepository.findWithSeatByIdIn(List.of(100L))).thenReturn(List.of(matchSeat));
        when(matchSeatRepository.releaseLockedHolds(List.of(100L))).thenReturn(1);

        int count = bookingService.expireStaleHolds();

        assertThat(count).isEqualTo(1);
        ArgumentCaptor<SeatStatusEvent> eventCaptor = ArgumentCaptor.forClass(SeatStatusEvent.class);
        verify(observer).onSeatStatusChanged(eventCaptor.capture());
        assertThat(eventCaptor.getValue().status()).isEqualTo(SeatStatus.FREE);
        assertThat(eventCaptor.getValue().holdExpiresAt()).isNull();
    }
}
