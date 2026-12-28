package bg.tues.tribuna.match;

import bg.tues.tribuna.stadium.SeatRun;
import com.fasterxml.jackson.annotation.JsonUnwrapped;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record CurrentMatchResponse(
        Header match,
        List<SectorPrices> sectors,
        Map<String, List<SeatRun>> taken
) {

    public record Header(
            @JsonUnwrapped MatchResponse details,
            String stadiumSlug,
            String homeClubSlug,
            String awayClubSlug
    ) {
    }

    public record SectorPrices(String code, String name, boolean closed, boolean guests, List<BlockPrice> blocks) {
    }

    public record BlockPrice(String code, BigDecimal price, boolean vip, boolean standing) {
    }
}
