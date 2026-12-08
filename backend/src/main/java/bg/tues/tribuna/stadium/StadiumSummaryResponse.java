package bg.tues.tribuna.stadium;

public record StadiumSummaryResponse(
        Long id,
        Long clubId,
        String name,
        String city,
        int capacity,
        int sectorCount
) {
}
