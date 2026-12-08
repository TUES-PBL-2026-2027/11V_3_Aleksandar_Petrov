package bg.tues.tribuna.club;

import java.time.Instant;

public record ClubResponse(
        Long id,
        String name,
        String city,
        String logoUrl,
        Instant createdAt
) {

    public static ClubResponse from(Club club) {
        return new ClubResponse(
                club.getId(),
                club.getName(),
                club.getCity(),
                club.getLogoUrl(),
                club.getCreatedAt()
        );
    }
}
