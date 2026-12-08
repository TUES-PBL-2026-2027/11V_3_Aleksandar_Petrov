package bg.tues.tribuna.stadium;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BlockSpec(
        @NotBlank @Size(max = 32) String code,
        @Min(1) @Max(StadiumLimits.MAX_BLOCK_ROWS) int rows,
        @Min(1) @Max(StadiumLimits.MAX_SEATS_PER_ROW) int seatsPerRow,
        boolean standing
) {
}
