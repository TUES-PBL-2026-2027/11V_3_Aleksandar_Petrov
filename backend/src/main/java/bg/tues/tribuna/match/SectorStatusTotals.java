package bg.tues.tribuna.match;

public record SectorStatusTotals(
        String sectorCode,
        String sectorName,
        SeatStatus status,
        long count
) {
}
