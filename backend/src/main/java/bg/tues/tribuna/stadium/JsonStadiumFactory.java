package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.common.Money;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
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
                request.slug(),
                request.name().trim(),
                request.city().trim(),
                totalCapacity,
                rawLayoutJson
        );
        return buildSectorsAndSeats(stadium, request.sectors());
    }

    // validated, counted and capped before any seat object exists
    private int calculateValidatedCapacity(List<SectorSpec> sectorSpecs) {
        Set<String> seenSectorCodes = new HashSet<>();
        Set<String> seenBlockCodes = new HashSet<>();
        long totalCapacity = 0;
        for (SectorSpec sectorSpec : sectorSpecs) {
            String sectorCode = sectorSpec.code().trim();
            if (!seenSectorCodes.add(sectorCode.toUpperCase(Locale.ROOT))) {
                throw new DomainException("Duplicate sector code: " + sectorCode);
            }
            for (BlockSpec blockSpec : sectorSpec.blocks()) {
                String blockCode = blockSpec.code().trim();
                if (!seenBlockCodes.add(blockCode.toUpperCase(Locale.ROOT))) {
                    throw new DomainException("Duplicate block code in the stadium: " + blockCode);
                }
                if (blockSpec.price() != null && blockSpec.price().compareTo(sectorSpec.basePrice()) < 0) {
                    throw new DomainException("Block " + blockCode + " costs less than the base price of sector " + sectorCode);
                }
                if (blockSpec.seats().isEmpty() && !sectorSpec.closed()) {
                    throw new DomainException("Block " + blockCode + " is in an open sector and has no seats");
                }
                totalCapacity += countValidatedSeats(blockCode, blockSpec.seats());
                if (totalCapacity > StadiumLimits.MAX_STADIUM_CAPACITY) {
                    throw new DomainException(
                            "Stadium capacity must be at most " + StadiumLimits.MAX_STADIUM_CAPACITY);
                }
            }
        }
        if (totalCapacity == 0) {
            throw new DomainException("A stadium needs at least one seat");
        }
        return (int) totalCapacity;
    }

    private long countValidatedSeats(String blockCode, List<SeatRun> runs) {
        long total = 0;
        int inRow = 0;
        SeatRun previous = null;
        for (SeatRun run : inSeatOrder(runs)) {
            String place = "block " + blockCode + ", row " + run.row();
            if (run.from() > run.to()) {
                throw new DomainException("A seat run ends before it starts: " + place);
            }
            boolean sameRow = previous != null && previous.row() == run.row();
            if (sameRow && run.from() <= previous.to()) {
                throw new DomainException("Seat runs overlap: " + place);
            }
            int length = run.to() - run.from() + 1;
            inRow = sameRow ? inRow + length : length;
            if (inRow > StadiumLimits.MAX_SEATS_PER_ROW) {
                throw new DomainException("A row holds at most " + StadiumLimits.MAX_SEATS_PER_ROW + " seats: " + place);
            }
            total += length;
            previous = run;
        }
        return total;
    }

    private static List<SeatRun> inSeatOrder(List<SeatRun> runs) {
        return runs.stream().sorted(Comparator.comparingInt(SeatRun::row).thenComparingInt(SeatRun::from)).toList();
    }

    private StadiumAggregate buildSectorsAndSeats(Stadium stadium, List<SectorSpec> sectorSpecs) {
        List<Sector> sectors = new ArrayList<>();
        List<Block> blocks = new ArrayList<>();
        List<Seat> seats = new ArrayList<>();
        for (SectorSpec sectorSpec : sectorSpecs) {
            BigDecimal basePrice = Money.round(sectorSpec.basePrice());
            Sector sector = new Sector(stadium, sectorSpec.code().trim(), sectorSpec.name().trim(), basePrice,
                    sectorSpec.closed(), sectorSpec.guests());
            sectors.add(sector);
            for (BlockSpec blockSpec : sectorSpec.blocks()) {
                BigDecimal surcharge = blockSpec.price() == null
                        ? null
                        : Money.round(blockSpec.price()).subtract(basePrice);
                Block block = new Block(sector, blockSpec.code().trim(), surcharge, blockSpec.vip(), blockSpec.standing());
                blocks.add(block);
                addSeats(seats, block, blockSpec.seats());
            }
        }
        return new StadiumAggregate(stadium, sectors, blocks, seats);
    }

    private void addSeats(List<Seat> seats, Block block, List<SeatRun> runs) {
        for (SeatRun run : inSeatOrder(runs)) {
            for (int seatNum = run.from(); seatNum <= run.to(); seatNum++) {
                seats.add(new Seat(block, run.row(), seatNum));
            }
        }
    }
}
