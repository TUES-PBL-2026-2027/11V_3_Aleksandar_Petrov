package bg.tues.tribuna.booking;

import bg.tues.tribuna.IntegrationTestSupport;
import bg.tues.tribuna.common.BookingConstants;
import bg.tues.tribuna.match.MatchStatus;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class ExpiredHoldBacklogTest extends IntegrationTestSupport {

    // its own runs would take batches away from the test
    @MockitoBean
    private ExpiredHoldCleanupJob cleanupJob;

    @Test
    void aBacklogIsReleasedOneBatchAtATime() {
        while (bookingService.expireStaleHolds() > 0) {
            // holds left over by other tests
        }
        int rows = BookingConstants.QUERY_CHUNK_SIZE / 1000;
        Long matchId = newMatch(newArena(block("A1", rows, 1000), block("A2", 1, 1)), MatchStatus.ON_SALE);
        transactionTemplate.executeWithoutResult(status -> entityManager
                .createQuery("""
                        update MatchSeat m set m.status = bg.tues.tribuna.match.SeatStatus.HELD,
                            m.heldByUser = :user, m.holdExpiresAt = :past, m.holdPrice = m.price
                        where m.match.id = :matchId""")
                .setParameter("user", newFan())
                .setParameter("past", Instant.now().minusSeconds(60))
                .setParameter("matchId", matchId)
                .executeUpdate());

        assertThat(bookingService.expireStaleHolds()).isEqualTo(BookingConstants.QUERY_CHUNK_SIZE);
        assertThat(bookingService.expireStaleHolds()).isEqualTo(1);
        assertThat(bookingService.expireStaleHolds()).isZero();
    }
}
