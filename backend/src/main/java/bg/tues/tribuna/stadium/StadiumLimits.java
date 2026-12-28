package bg.tues.tribuna.stadium;

public final class StadiumLimits {

    public static final int MAX_STADIUM_CAPACITY = 100_000;
    public static final int MAX_BLOCK_ROWS = 1_000;
    public static final int MAX_SEATS_PER_ROW = 1_000;
    // standing places are numbered across a whole stadium, so a number can be far above a row's length
    public static final int MAX_SEAT_NUMBER = MAX_STADIUM_CAPACITY;

    private StadiumLimits() {
    }
}
