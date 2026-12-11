package bg.tues.tribuna.stats;

import java.math.BigDecimal;

public record OverviewStatsResponse(
        long totalClubs,
        long totalStadiums,
        long totalMatches,
        long soldTickets,
        BigDecimal totalRevenue
) {
}
