package bg.tues.tribuna.catalog;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import static org.assertj.core.api.Assertions.assertThat;

class DemoCrowdTest {

    private static final int ROWS = 20;
    private static final int PER_ROW = 40;

    private final List<DemoCrowd.Place> block = block(ROWS, PER_ROW);

    @Test
    void takesAFewNeighboursMoreOftenInFrontAndTheSameEveryTime() {
        int front = 0;
        int taken = 0;
        for (int seed = 0; seed < 20; seed++) {
            List<Long> picked = DemoCrowd.pick(block, new Random(seed));

            assertThat(picked).doesNotHaveDuplicates().isEqualTo(DemoCrowd.pick(block, new Random(seed)));
            assertThat((double) picked.size() / block.size()).isBetween(0.15, 0.35);
            // ids follow the row, so a neighbour is the next id of the same row
            long alone = picked.stream().filter(id -> !besideOneOf(id, picked)).count();
            assertThat((double) alone / picked.size()).isLessThan(0.15);
            front += (int) picked.stream().filter(id -> id < ROWS / 2 * PER_ROW).count();
            taken += picked.size();
        }
        assertThat((double) front / taken).isGreaterThan(0.55);
    }

    @Test
    void neverSellsOutABlock() {
        for (int places = 0; places < 8; places++) {
            for (int seed = 0; seed < 50; seed++) {
                assertThat(DemoCrowd.pick(block(1, places), new Random(seed)).size()).isLessThan(Math.max(1, places));
            }
        }
    }

    private static boolean besideOneOf(long id, List<Long> picked) {
        return id % PER_ROW != 0 && picked.contains(id - 1) || id % PER_ROW != PER_ROW - 1 && picked.contains(id + 1);
    }

    private static List<DemoCrowd.Place> block(int rows, int perRow) {
        List<DemoCrowd.Place> places = new ArrayList<>();
        for (int i = 0; i < rows * perRow; i++) {
            places.add(new DemoCrowd.Place(i, i / perRow + 1, i % perRow + 1));
        }
        return places;
    }
}
