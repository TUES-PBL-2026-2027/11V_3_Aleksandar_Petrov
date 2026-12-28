package bg.tues.tribuna;

import bg.tues.tribuna.booking.SeatStatusEvent;
import bg.tues.tribuna.booking.SeatStatusObserver;
import bg.tues.tribuna.booking.SeatStatusPublisher;
import bg.tues.tribuna.match.SeatStatus;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

class SeatEventIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private SeatStatusPublisher publisher;

    private final List<SeatStatusEvent> received = new CopyOnWriteArrayList<>();
    private final SeatStatusObserver recorder = received::add;
    private Long matchId;
    private Long seatId;

    @BeforeEach
    void listen() {
        matchId = newMatchOnSale(1);
        seatId = seatIds(matchId).get(0);
        publisher.register(recorder);
    }

    @AfterEach
    void stopListening() {
        publisher.unregister(recorder);
    }

    @Test
    void rolledBackHoldPublishesNothing() {
        Long fanId = newFan().getId();

        transactionTemplate.executeWithoutResult(status -> {
            bookingService.holdSeat(matchId, seatId, fanId);
            status.setRollbackOnly();
        });

        assertThat(eventsForThisMatch()).isEmpty();
    }

    @Test
    void committedHoldPublishesOneEventAndOnlyAfterCommit() {
        Long fanId = newFan().getId();

        transactionTemplate.executeWithoutResult(status -> {
            bookingService.holdSeat(matchId, seatId, fanId);
            assertThat(eventsForThisMatch()).isEmpty();
        });

        assertThat(eventsForThisMatch()).extracting(SeatStatusEvent::status, SeatStatusEvent::seatCode)
                .containsExactly(tuple(SeatStatus.HELD, "A1-R1-N1"));
    }

    @Test
    void failingObserverDoesNotFailTheHold() {
        SeatStatusObserver broken = event -> {
            throw new IllegalStateException("transport down");
        };
        publisher.register(broken);
        try {
            bookingService.holdSeat(matchId, seatId, newFan().getId());
        } finally {
            publisher.unregister(broken);
        }

        assertThat(seat(seatId).getStatus()).isEqualTo(SeatStatus.HELD);
    }

    @Test
    void cleanupRacingATakeoverPublishesNoFree() throws Exception {
        bookingService.holdSeat(matchId, seatId, newFan().getId());
        expireHold(seatId);
        Long nextFan = newFan().getId();

        ExecutorService cleanup = Executors.newSingleThreadExecutor();
        try {
            Future<?> run = transactionTemplate.execute(status -> {
                bookingService.holdSeat(matchId, seatId, nextFan);
                Future<?> future = cleanup.submit(bookingService::expireStaleHolds);
                try {
                    future.get(BLOCKED_MILLIS, TimeUnit.MILLISECONDS);
                } catch (TimeoutException ex) {
                    // waiting for the takeover to commit is allowed too
                } catch (InterruptedException | ExecutionException ex) {
                    throw new IllegalStateException(ex);
                }
                return future;
            });
            run.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } finally {
            cleanup.shutdownNow();
        }

        assertThat(eventsForThisMatch()).extracting(SeatStatusEvent::status)
                .containsExactly(SeatStatus.HELD, SeatStatus.HELD);
        assertThat(seat(seatId).getStatus()).isEqualTo(SeatStatus.HELD);
    }

    private List<SeatStatusEvent> eventsForThisMatch() {
        return received.stream().filter(event -> event.matchId().equals(matchId)).toList();
    }
}
