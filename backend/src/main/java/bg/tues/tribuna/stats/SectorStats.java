package bg.tues.tribuna.stats;

import java.math.BigDecimal;

public record SectorStats(
        String sectorCode,
        String sectorName,
        long total,
        long sold,
        long held,
        long free,
        BigDecimal revenue
) {
}
