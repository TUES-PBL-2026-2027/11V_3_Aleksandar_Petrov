package bg.tues.tribuna.booking;

import bg.tues.tribuna.match.SeatStatus;

import java.math.BigDecimal;
import java.time.Instant;

public record HoldSeatResponse(
        Long matchSeatId,
        Long seatId,
        SeatStatus status,
        Instant holdExpiresAt,
        BigDecimal price
) {
}
