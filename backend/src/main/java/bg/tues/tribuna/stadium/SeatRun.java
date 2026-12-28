package bg.tues.tribuna.stadium;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** Seats from..to of one row, written in JSON as [row, from, to]. */
public record SeatRun(
        @Min(1) @Max(StadiumLimits.MAX_BLOCK_ROWS) int row,
        @Min(1) @Max(StadiumLimits.MAX_SEAT_NUMBER) int from,
        @Min(1) @Max(StadiumLimits.MAX_SEAT_NUMBER) int to
) {

    @JsonCreator
    static SeatRun fromJson(int[] values) {
        if (values.length != 3) {
            throw new IllegalArgumentException("A seat run is [row, from, to]");
        }
        return new SeatRun(values[0], values[1], values[2]);
    }

    @JsonValue
    int[] toJson() {
        return new int[]{row, from, to};
    }
}
