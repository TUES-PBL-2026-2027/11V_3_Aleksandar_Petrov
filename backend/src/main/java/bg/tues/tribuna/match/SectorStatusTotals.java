package bg.tues.tribuna.match;

import java.math.BigDecimal;

public record SectorStatusTotals(
        String sectorCode,
        String sectorName,
        SeatStatus status,
        long count,
        BigDecimal price
) {
}
