package bg.tues.tribuna.match;

import java.math.BigDecimal;
import java.time.Instant;

public record MatchSeatResponse(
        Long id,
        Long matchId,
        Long seatId,
        Long sectorId,
        String sectorCode,
        String blockCode,
        int rowNum,
        int seatNum,
        boolean standing,
        BigDecimal price,
        SeatStatus status,
        Instant holdExpiresAt
) {

    public static MatchSeatResponse from(MatchSeat matchSeat) {
        return new MatchSeatResponse(
                matchSeat.getId(),
                matchSeat.getMatch().getId(),
                matchSeat.getSeat().getId(),
                matchSeat.getSeat().getSector().getId(),
                matchSeat.getSeat().getSector().getCode(),
                matchSeat.getSeat().getBlockCode(),
                matchSeat.getSeat().getRowNum(),
                matchSeat.getSeat().getSeatNum(),
                matchSeat.getSeat().isStanding(),
                matchSeat.getPrice(),
                matchSeat.getStatus(),
                matchSeat.getHoldExpiresAt()
        );
    }
}
