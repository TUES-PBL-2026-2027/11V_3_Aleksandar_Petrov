package bg.tues.tribuna.match;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

public record CreateMatchRequest(
        @NotNull Long stadiumId,
        @NotNull Long homeClubId,
        @NotNull Long awayClubId,
        @NotNull Instant kickoffAt,
        MatchStatus status,
        List<@NotNull @Valid PriceZoneRequest> priceZones
) {
}
