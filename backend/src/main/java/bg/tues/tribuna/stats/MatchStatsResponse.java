package bg.tues.tribuna.stats;

import java.math.BigDecimal;
import java.util.List;

public record MatchStatsResponse(
        Long matchId,
        long totalSeats,
        long freeSeats,
        long heldSeats,
        long soldSeats,
        long checkedInTickets,
        BigDecimal revenue,
        List<SectorStats> sectors
) {
}
