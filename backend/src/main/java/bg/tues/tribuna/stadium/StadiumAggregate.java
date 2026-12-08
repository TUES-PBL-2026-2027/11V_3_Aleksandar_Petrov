package bg.tues.tribuna.stadium;

import java.util.List;

public record StadiumAggregate(
        Stadium stadium,
        List<Sector> sectors,
        List<Seat> seats
) {
}
