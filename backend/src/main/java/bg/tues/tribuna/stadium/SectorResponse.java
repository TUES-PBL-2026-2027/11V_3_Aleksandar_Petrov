package bg.tues.tribuna.stadium;

import java.math.BigDecimal;

public record SectorResponse(
        Long id,
        Long stadiumId,
        String code,
        String name,
        BigDecimal basePrice
) {

    public static SectorResponse from(Sector sector) {
        return new SectorResponse(
                sector.getId(),
                sector.getStadium().getId(),
                sector.getCode(),
                sector.getName(),
                sector.getBasePrice()
        );
    }
}
