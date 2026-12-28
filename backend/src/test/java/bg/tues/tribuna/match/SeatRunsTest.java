package bg.tues.tribuna.match;

import bg.tues.tribuna.stadium.SeatRun;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class SeatRunsTest {

    @Test
    void neighboursMergeAndAGapANewRowOrABlockStartsANewRun() {
        Map<String, List<SeatRun>> runs = SeatRuns.of(List.of(
                new TakenSeat("A-1", 1, 3), new TakenSeat("A-1", 1, 4), new TakenSeat("A-1", 1, 6),
                new TakenSeat("A-1", 2, 7), new TakenSeat("A-2", 2, 8)));

        assertThat(runs).containsExactly(
                Map.entry("A-1", List.of(new SeatRun(1, 3, 4), new SeatRun(1, 6, 6), new SeatRun(2, 7, 7))),
                Map.entry("A-2", List.of(new SeatRun(2, 8, 8))));
        assertThat(SeatRuns.of(List.of())).isEmpty();
    }
}
