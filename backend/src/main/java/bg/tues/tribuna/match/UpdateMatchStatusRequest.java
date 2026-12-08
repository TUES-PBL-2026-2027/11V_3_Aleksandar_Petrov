package bg.tues.tribuna.match;

import jakarta.validation.constraints.NotNull;

public record UpdateMatchStatusRequest(@NotNull MatchStatus status) {
}
