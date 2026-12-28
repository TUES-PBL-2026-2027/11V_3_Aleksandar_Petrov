package bg.tues.tribuna.common;

public final class BookingConstants {

    public static final int HOLD_DURATION_MINUTES = 10;
    public static final int MAX_SEATS_PER_ORDER = 6;
    public static final long CLEANUP_INTERVAL_MS = 30_000L;

    // ids per IN query: PostgreSQL allows at most 65535 bind parameters per statement
    public static final int QUERY_CHUNK_SIZE = 10_000;

    private BookingConstants() {
    }
}
