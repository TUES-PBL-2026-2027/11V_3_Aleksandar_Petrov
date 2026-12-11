package bg.tues.tribuna.booking;

import bg.tues.tribuna.common.BookingConstants;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ExpiredHoldCleanupJob {

    private final BookingService bookingService;

    public ExpiredHoldCleanupJob(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @Scheduled(fixedDelay = BookingConstants.CLEANUP_INTERVAL_MS)
    public void cleanupExpiredHolds() {
        bookingService.expireStaleHolds();
    }
}
