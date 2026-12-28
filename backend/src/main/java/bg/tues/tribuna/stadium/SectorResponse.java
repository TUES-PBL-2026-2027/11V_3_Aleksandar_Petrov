package bg.tues.tribuna.stadium;

import java.math.BigDecimal;
import java.util.List;

public record SectorResponse(
        Long id,
        Long stadiumId,
        String code,
        String name,
        BigDecimal basePrice,
        boolean closed,
        boolean guests,
        List<BlockInfo> blocks
) {

    public record BlockInfo(String code, boolean vip, boolean standing) {
    }

    public static SectorResponse from(Sector sector, List<Block> blocks) {
        return new SectorResponse(
                sector.getId(),
                sector.getStadium().getId(),
                sector.getCode(),
                sector.getName(),
                sector.getBasePrice(),
                sector.isClosed(),
                sector.isGuests(),
                blocks.stream()
                        .map(block -> new BlockInfo(block.getCode(), block.isVip(), block.isStanding()))
                        .toList()
        );
    }
}
