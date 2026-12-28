package bg.tues.tribuna.club;

import java.time.Instant;

public record ClubResponse(
        Long id,
        String slug,
        String name,
        String city,
        int league,
        String logoUrl,
        Instant createdAt
) {

    public static ClubResponse from(Club club) {
        return new ClubResponse(
                club.getId(),
                club.getSlug(),
                club.getName(),
                club.getCity(),
                club.getLeague(),
                club.getLogoUrl(),
                club.getCreatedAt()
        );
    }
}
