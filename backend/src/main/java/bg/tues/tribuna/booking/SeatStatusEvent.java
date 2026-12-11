package bg.tues.tribuna.booking;

import bg.tues.tribuna.match.SeatStatus;

import java.time.Instant;

public record SeatStatusEvent(
        Long matchId,
        Long matchSeatId,
        Long seatId,
        SeatStatus status,
        Instant holdExpiresAt
) {
}
