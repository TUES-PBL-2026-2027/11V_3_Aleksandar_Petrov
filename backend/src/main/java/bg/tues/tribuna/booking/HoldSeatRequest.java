package bg.tues.tribuna.booking;

import jakarta.validation.constraints.NotNull;

public record HoldSeatRequest(@NotNull Long matchSeatId) {
}
