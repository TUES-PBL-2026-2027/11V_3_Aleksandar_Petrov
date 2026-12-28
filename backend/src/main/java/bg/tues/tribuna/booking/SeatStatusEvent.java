package bg.tues.tribuna.booking;

import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.match.SeatStatus;
import bg.tues.tribuna.stadium.Seat;

import java.time.Instant;

public record SeatStatusEvent(
        Long matchId,
        Long matchSeatId,
        Long seatId,
        String seatCode,
        SeatStatus status,
        Instant holdExpiresAt
) {

    static SeatStatusEvent of(MatchSeat matchSeat, SeatStatus status, Instant holdExpiresAt) {
        Seat seat = matchSeat.getSeat();
        return new SeatStatusEvent(
                matchSeat.getMatch().getId(), matchSeat.getId(), seat.getId(), seat.code(), status, holdExpiresAt);
    }
}
