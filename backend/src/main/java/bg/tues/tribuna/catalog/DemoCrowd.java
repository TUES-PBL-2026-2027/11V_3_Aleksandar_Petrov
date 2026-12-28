package bg.tues.tribuna.catalog;

import java.util.ArrayList;
import java.util.IntSummaryStatistics;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

/** Picks which seats of a block are already sold in the demo data. */
final class DemoCrowd {

    private static final double MIN_SHARE = 0.15;
    private static final double MAX_SHARE = 0.35;
    // the chance that a group settles on a row, against 1 for the front one
    private static final double BACK_ROW_APPEAL = 0.3;
    private static final int[] GROUP_SIZES = {1, 2, 2, 2, 2, 3, 3, 4, 4, 5, 6};

    record Place(long id, int row, int number) {
    }

    private DemoCrowd() {
    }

    /** The ids of the taken places of one block, never all of them; the places must come ordered by row and number. */
    static List<Long> pick(List<Place> block, Random random) {
        if (block.isEmpty()) {
            return List.of();
        }
        double share = MIN_SHARE + (MAX_SHARE - MIN_SHARE) * random.nextDouble();
        int target = (int) Math.min(Math.round(block.size() * share), block.size() - 1L);
        IntSummaryStatistics rows = block.stream().mapToInt(Place::row).summaryStatistics();
        double depth = Math.max(1, rows.getMax() - rows.getMin());
        Set<Long> taken = new LinkedHashSet<>();
        while (taken.size() < target) {
            int first = random.nextInt(block.size());
            double back = (block.get(first).row() - rows.getMin()) / depth;
            if (random.nextDouble() > 1 - (1 - BACK_ROW_APPEAL) * back) {
                continue;
            }
            int size = GROUP_SIZES[random.nextInt(GROUP_SIZES.length)];
            for (int i = first; i < block.size() && i < first + size && taken.size() < target; i++) {
                Place place = block.get(i);
                boolean beside = i == first || place.row() == block.get(i - 1).row()
                        && place.number() == block.get(i - 1).number() + 1;
                if (!beside || !taken.add(place.id())) {
                    break;
                }
            }
        }
        return new ArrayList<>(taken);
    }
}
