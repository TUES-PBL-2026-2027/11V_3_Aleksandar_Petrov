package bg.tues.tribuna;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.booking.ExpiredHoldCleanupJob;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.stats.StatsService;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.assertj.core.api.Assertions.assertThat;

class QueryCountIntegrationTest extends IntegrationTestSupport {

    private static final int FEW_SEATS = 5;
    private static final int MANY_SEATS = 300;
    private static final int MANY_ORDERS = 5;
    private static final long MAX_STATEMENTS = 5;

    // its scheduled queries would be counted too
    @MockitoBean
    private ExpiredHoldCleanupJob cleanupJob;
    @Autowired
    private StatsService statsService;
    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @Test
    void seatListQueryCountDoesNotGrowWithSeats() {
        Long small = newMatchOnSale(FEW_SEATS);
        Long large = newMatchOnSale(MANY_SEATS);

        assertSameSmallCount(
                statements(() -> assertThat(matchService.getMatchSeats(small)).hasSize(FEW_SEATS)),
                statements(() -> assertThat(matchService.getMatchSeats(large)).hasSize(MANY_SEATS)));
    }

    @Test
    void matchStatsQueryCountDoesNotGrowWithSeats() {
        Long small = newMatchOnSale(FEW_SEATS);
        Long large = newMatchOnSale(MANY_SEATS);
        AuthenticatedUser admin = newAdminActor();

        assertSameSmallCount(
                statements(() -> assertThat(statsService.getMatchStats(small, admin).totalSeats()).isEqualTo(FEW_SEATS)),
                statements(() -> assertThat(statsService.getMatchStats(large, admin).totalSeats()).isEqualTo(MANY_SEATS)));
    }

    @Test
    void myOrdersQueryCountDoesNotGrowWithOrders() {
        Arena arena = newArena(block("A1", 1, 2));
        User occasional = newFan();
        User regular = newFan();
        Long first = newMatch(arena, MatchStatus.ON_SALE);
        buy(first, seatIds(first).get(0), occasional);
        for (int i = 0; i < MANY_ORDERS; i++) {
            Long matchId = newMatch(arena, MatchStatus.ON_SALE);
            buy(matchId, seatIds(matchId).get(1), regular);
        }

        assertSameSmallCount(
                statements(() -> assertThat(bookingService.getUserOrders(occasional.getId())).hasSize(1)),
                statements(() -> assertThat(bookingService.getUserOrders(regular.getId())).hasSize(MANY_ORDERS)));
    }

    @Test
    void stadiumListQueryCountDoesNotGrowWithStadiums() {
        newArena(block("A1", 1, 1));
        long before = statements(() -> stadiumService.getAll());
        newArena(block("A1", 1, 1));
        newArena(block("A1", 1, 1));

        assertSameSmallCount(before, statements(() -> stadiumService.getAll()));
    }

    @Test
    void currentMatchQueryCountDoesNotGrowWithSeatsOrBlocks() {
        Arena small = newArena(block("A1", 1, FEW_SEATS));
        Arena large = newArena(block("A1", 1, MANY_SEATS), block("A2", 1, 1), block("A3", 1, 1));
        String smallSlug = slugOf(small);
        String largeSlug = slugOf(large);
        newMatch(small, MatchStatus.ON_SALE);
        Long matchId = newMatch(large, MatchStatus.ON_SALE);
        seatIds(matchId).stream().limit(MANY_ORDERS).forEach(seatId -> buy(matchId, seatId, newFan()));

        assertSameSmallCount(
                statements(() -> assertThat(matchService.getCurrent(smallSlug).taken()).isEmpty()),
                statements(() -> assertThat(matchService.getCurrent(largeSlug).taken()).containsOnlyKeys("A1")));
    }

    @Test
    void sectorListQueryCountDoesNotGrowWithSectors() {
        Arena one = newArena(block("A1", 1, 1));
        Arena three = newArenaOf(sector("A", false, block("A1", 1, 1)), sector("B", false, block("B1", 1, 1)),
                sector("C", false, block("C1", 1, 1)));

        assertSameSmallCount(
                statements(() -> assertThat(stadiumService.getSectors(one.stadiumId())).hasSize(1)),
                statements(() -> assertThat(stadiumService.getSectors(three.stadiumId())).hasSize(3)));
    }

    private String slugOf(Arena arena) {
        return stadiumService.getById(arena.stadiumId()).slug();
    }

    private void assertSameSmallCount(long small, long large) {
        assertThat(large).isEqualTo(small).isLessThanOrEqualTo(MAX_STATEMENTS);
    }

    private long statements(Runnable action) {
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);
        statistics.clear();
        action.run();
        long count = statistics.getPrepareStatementCount();
        statistics.setStatisticsEnabled(false);
        return count;
    }
}
