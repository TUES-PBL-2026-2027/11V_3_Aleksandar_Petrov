package bg.tues.tribuna.match;

import java.math.BigDecimal;

public record PriceZoneResponse(
        Long id,
        Long matchId,
        Long sectorId,
        String sectorCode,
        BigDecimal price
) {

    public static PriceZoneResponse from(PriceZone zone) {
        return new PriceZoneResponse(
                zone.getId(),
                zone.getMatch().getId(),
                zone.getSector().getId(),
                zone.getSector().getCode(),
                zone.getPrice()
        );
    }
}
