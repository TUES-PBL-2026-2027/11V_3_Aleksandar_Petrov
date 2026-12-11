package bg.tues.tribuna;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.common.BookingConstants;
import bg.tues.tribuna.common.ConflictException;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.match.SeatStatus;
import bg.tues.tribuna.ticket.TicketService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.util.List;
import java.util.Objects;

import static org.assertj.core.api.Assertions.assertThat;

class BookingRaceIntegrationTest extends IntegrationTestSupport {

    private static final int SCANNERS = 8;
    private static final int HOLD_ATTEMPTS = 10;

    @Autowired
    private TicketService ticketService;

    @Test
    void parallelScansOfOneTicketCheckInExactlyOnce() throws Exception {
        Long matchId = newMatchOnSale(1);
        String qrCode = buy(matchId, seatIds(matchId).get(0), newFan()).tickets().get(0).qrCode();
        AuthenticatedUser admin = newAdminActor();

        List<Throwable> outcomes = race(SCANNERS, thread -> ticketService.checkIn(qrCode, admin));

        assertThat(outcomes).filteredOn(Objects::isNull).hasSize(1);
        assertThat(outcomes).filteredOn(Objects::nonNull).hasSize(SCANNERS - 1)
                .allSatisfy(ex -> assertThat(ex).isInstanceOf(ConflictException.class));
    }

    @Test
    void oneUsersParallelHoldsStopAtTheSeatLimit() throws Exception {
        Long matchId = newMatchOnSale(HOLD_ATTEMPTS);
        List<Long> seats = seatIds(matchId);
        User fan = newFan();

        List<Throwable> outcomes = race(HOLD_ATTEMPTS,
                thread -> bookingService.holdSeat(matchId, seats.get(thread), fan.getId()));

        assertThat(outcomes).filteredOn(Objects::isNull).hasSize(BookingConstants.MAX_SEATS_PER_ORDER);
        assertThat(outcomes).filteredOn(Objects::nonNull)
                .hasSize(HOLD_ATTEMPTS - BookingConstants.MAX_SEATS_PER_ORDER)
                .allSatisfy(ex -> assertThat(ex).isInstanceOf(DomainException.class));
        assertThat(matchSeatRepository.countByMatchIdAndHeldByUserIdAndStatusAndHoldExpiresAtAfter(
                matchId, fan.getId(), SeatStatus.HELD, Instant.now()))
                .isEqualTo(BookingConstants.MAX_SEATS_PER_ORDER);
    }
}
