package bg.tues.tribuna.match;

import java.time.Instant;

public record MatchResponse(
        Long id,
        Long stadiumId,
        String stadiumName,
        Long homeClubId,
        String homeClubName,
        Long awayClubId,
        String awayClubName,
        Instant kickoffAt,
        MatchStatus status,
        Instant createdAt
) {

    public static MatchResponse from(Match match) {
        return new MatchResponse(
                match.getId(),
                match.getStadium().getId(),
                match.getStadium().getName(),
                match.getHomeClub().getId(),
                match.getHomeClub().getName(),
                match.getAwayClub().getId(),
                match.getAwayClub().getName(),
                match.getKickoffAt(),
                match.getStatus(),
                match.getCreatedAt()
        );
    }
}
