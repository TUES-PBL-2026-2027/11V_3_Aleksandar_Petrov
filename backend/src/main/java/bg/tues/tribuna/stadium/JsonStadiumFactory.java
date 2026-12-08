package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.Money;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public class JsonStadiumFactory implements StadiumFactory {

    @Override
    public StadiumAggregate build(Club club, StadiumUploadRequest request, String rawLayoutJson) {
        if (club == null) {
            throw new DomainException("Club is required to build a stadium");
        }
        if (rawLayoutJson == null || rawLayoutJson.isBlank()) {
            throw new DomainException("Stadium layout JSON must not be blank");
        }

        int totalCapacity = calculateValidatedCapacity(request.sectors());
        Stadium stadium = new Stadium(
                club,
                request.name().trim(),
                request.city().trim(),
                totalCapacity,
                rawLayoutJson
        );
        return buildSectorsAndSeats(stadium, request.sectors());
    }

    // counted and capped before any seat object exists
    private int calculateValidatedCapacity(List<SectorSpec> sectorSpecs) {
        Set<String> seenSectorCodes = new HashSet<>();
        long totalCapacity = 0;
        for (SectorSpec sectorSpec : sectorSpecs) {
            validateSectorSpec(sectorSpec, seenSectorCodes);
            for (BlockSpec blockSpec : sectorSpec.blocks()) {
                totalCapacity += (long) blockSpec.rows() * blockSpec.seatsPerRow();
                if (totalCapacity > StadiumLimits.MAX_STADIUM_CAPACITY) {
                    throw new DomainException(
                            "Stadium capacity must be at most " + StadiumLimits.MAX_STADIUM_CAPACITY);
                }
            }
        }
        return (int) totalCapacity;
    }

    private StadiumAggregate buildSectorsAndSeats(Stadium stadium, List<SectorSpec> sectorSpecs) {
        List<Sector> sectors = new ArrayList<>();
        List<Seat> seats = new ArrayList<>();
        for (SectorSpec sectorSpec : sectorSpecs) {
            BigDecimal basePrice = Money.round(sectorSpec.basePrice());
            Sector sector = new Sector(stadium, sectorSpec.code().trim(), sectorSpec.name().trim(), basePrice);
            sectors.add(sector);
            sectorSpec.blocks().forEach(blockSpec -> addBlockSeats(seats, sector, blockSpec));
        }
        return new StadiumAggregate(stadium, sectors, seats);
    }

    private void addBlockSeats(List<Seat> seats, Sector sector, BlockSpec blockSpec) {
        String blockCode = blockSpec.code().trim();
        for (int row = 1; row <= blockSpec.rows(); row++) {
            for (int seatNum = 1; seatNum <= blockSpec.seatsPerRow(); seatNum++) {
                seats.add(new Seat(sector, blockCode, row, seatNum, blockSpec.standing()));
            }
        }
    }

    private void validateSectorSpec(SectorSpec sectorSpec, Set<String> seenSectorCodes) {
        String normalizedSectorCode = sectorSpec.code().trim().toUpperCase(Locale.ROOT);
        if (!seenSectorCodes.add(normalizedSectorCode)) {
            throw new DomainException("Duplicate sector code: " + sectorSpec.code().trim());
        }

        Set<String> seenBlockCodes = new HashSet<>();
        for (BlockSpec blockSpec : sectorSpec.blocks()) {
            String normalizedBlockCode = blockSpec.code().trim().toUpperCase(Locale.ROOT);
            if (!seenBlockCodes.add(normalizedBlockCode)) {
                throw new DomainException(
                        "Duplicate block code '" + blockSpec.code().trim() + "' in sector: " + sectorSpec.code().trim()
                );
            }
        }
    }
}
