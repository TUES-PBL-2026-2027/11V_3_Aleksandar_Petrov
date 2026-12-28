package bg.tues.tribuna.match;

import bg.tues.tribuna.stadium.SeatRun;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class SeatRuns {

    private SeatRuns() {
    }

    /** Runs per block code; the seats must come ordered by block, row and number. */
    public static Map<String, List<SeatRun>> of(List<TakenSeat> seats) {
        Map<String, List<SeatRun>> runsByBlock = new LinkedHashMap<>();
        for (TakenSeat seat : seats) {
            List<SeatRun> runs = runsByBlock.computeIfAbsent(seat.blockCode(), code -> new ArrayList<>());
            SeatRun last = runs.isEmpty() ? null : runs.get(runs.size() - 1);
            if (last != null && last.row() == seat.rowNum() && last.to() + 1 == seat.seatNum()) {
                runs.set(runs.size() - 1, new SeatRun(last.row(), last.from(), seat.seatNum()));
            } else {
                runs.add(new SeatRun(seat.rowNum(), seat.seatNum(), seat.seatNum()));
            }
        }
        return runsByBlock;
    }
}
