package bg.tues.tribuna;

import bg.tues.tribuna.stats.MatchStatsResponse;
import bg.tues.tribuna.stats.StatsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class StatsIncomeIntegrationTest extends IntegrationTestSupport {

    @Autowired
    private StatsService statsService;

    @Test
    void onlyPaidTicketsAreIncome() {
        Long matchId = newMatchOnSale(3);
        List<Long> matchSeats = seatIds(matchId);
        List<Long> demo = List.of(seat(matchSeats.get(0)).getSeat().getId());
        matchService.sellSeats(matchId, demo, newFan());

        MatchStatsResponse stats = statsService.getMatchStats(matchId, newAdminActor());
        assertThat(stats.soldSeats()).isEqualTo(1);
        assertThat(stats.revenue()).isZero();

        BigDecimal before = statsService.getOverview().totalRevenue();
        buy(matchId, matchSeats.get(1), newFan());

        stats = statsService.getMatchStats(matchId, newAdminActor());
        assertThat(stats.soldSeats()).isEqualTo(2);
        assertThat(stats.revenue())
                .isEqualByComparingTo(BASE_PRICE)
                .isEqualByComparingTo(statsService.getOverview().totalRevenue().subtract(before));
        assertThat(stats.sectors()).singleElement()
                .satisfies(sector -> assertThat(sector.revenue()).isEqualByComparingTo(BASE_PRICE));
        assertThatThrownBy(() -> matchService.sellSeats(matchId, demo, newFan()))
                .hasMessageContaining("Only 0 of 1 seats");
    }
}
