package bg.tues.tribuna;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.booking.CheckoutRequest;
import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.match.MatchSeatResponse;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.match.PriceZoneRepository;
import bg.tues.tribuna.match.PriceZoneRequest;
import bg.tues.tribuna.match.SeatStatus;
import bg.tues.tribuna.match.pricing.PricingConstants;
import bg.tues.tribuna.stadium.BlockSpec;
import bg.tues.tribuna.stadium.SeatRun;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

class PriceUpdateIntegrationTest extends IntegrationTestSupport {

    private static final BigDecimal NEW_PRICE = new BigDecimal("20.00");

    @Autowired
    private PriceZoneRepository priceZoneRepository;

    @Test
    void priceUpdateKeepsSeatSoldWhileTheUpdateWasAlreadyRunning() {
        Arena arena = newArena(block("A1", 1, 3), new BlockSpec("VIP1", null, true, false, List.of(new SeatRun(1, 1, 1))));
        Long matchId = newMatch(arena, MatchStatus.ON_SALE);
        List<MatchSeatResponse> seats = matchService.getMatchSeats(matchId);
        List<Long> regular = seats.stream().filter(s -> s.blockCode().equals("A1")).map(MatchSeatResponse::id).toList();
        Long soldId = regular.get(0);
        Long freeId = regular.get(1);
        Long heldId = regular.get(2);
        Long vipId = seats.stream().filter(s -> s.blockCode().equals("VIP1")).findFirst().orElseThrow().id();
        User buyer = newFan();
        bookingService.holdSeat(matchId, heldId, newFan().getId());
        AuthenticatedUser admin = newAdminActor();

        ExecutorService otherTransaction = Executors.newSingleThreadExecutor();
        try {
            transactionTemplate.executeWithoutResult(status -> {
                // the price update's transaction has already seen every seat as it was before the sale
                matchSeatRepository.findByMatchId(matchId);
                try {
                    otherTransaction.submit(() -> buy(matchId, soldId, buyer)).get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
                } catch (Exception ex) {
                    throw new IllegalStateException(ex);
                }
                setPrice(matchId, arena, NEW_PRICE, admin);
            });
        } finally {
            otherTransaction.shutdownNow();
        }

        MatchSeat sold = seat(soldId);
        assertThat(sold.getStatus()).isEqualTo(SeatStatus.SOLD);
        assertThat(sold.getHeldByUser().getId()).isEqualTo(buyer.getId());
        assertThat(sold.getPrice()).isEqualByComparingTo(BASE_PRICE);
        assertThat(seat(freeId).getPrice()).isEqualByComparingTo(NEW_PRICE);
        assertThat(seat(vipId).getPrice())
                .isEqualByComparingTo(NEW_PRICE.multiply(PricingConstants.VIP_PRICE_MULTIPLIER));
        assertThat(seat(heldId).getStatus()).isEqualTo(SeatStatus.HELD);
        assertThat(seat(heldId).getPrice()).isEqualByComparingTo(NEW_PRICE);
        assertThat(seat(heldId).getHoldPrice()).isEqualByComparingTo(BASE_PRICE);
    }

    @Test
    void secondPriceUpdateWaitsSoZoneAndSeatsStayEqual() throws Exception {
        Arena arena = newArena(block("A1", 1, 3));
        Long matchId = newMatch(arena, MatchStatus.ON_SALE);
        AuthenticatedUser admin = newAdminActor();

        // the second update sets the price it saw before the first committed, the worst case
        Throwable failure = runAgainstOpenTransaction(
                () -> setPrice(matchId, arena, NEW_PRICE, admin),
                () -> setPrice(matchId, arena, BASE_PRICE, admin));

        assertThat(failure).isNull();
        BigDecimal zonePrice = priceZoneRepository.findByMatchId(matchId).get(0).getPrice();
        assertThat(seatIds(matchId)).allSatisfy(id -> assertThat(seat(id).getPrice()).isEqualByComparingTo(zonePrice));
    }

    @Test
    void holdKeepsItsPriceAndAReleasedSeatGetsTheNewOne() {
        Arena arena = newArena(block("A1", 1, 2));
        Long matchId = newMatch(arena, MatchStatus.ON_SALE);
        Long released = seatIds(matchId).get(0);
        Long bought = seatIds(matchId).get(1);
        User fan = newFan();
        bookingService.holdSeat(matchId, released, fan.getId());
        bookingService.holdSeat(matchId, bought, fan.getId());

        setPrice(matchId, arena, NEW_PRICE, newAdminActor());
        bookingService.releaseHold(matchId, released, fan.getId());

        assertThat(bookingService.holdSeat(matchId, released, newFan().getId()).price())
                .isEqualByComparingTo(NEW_PRICE);
        assertThat(bookingService.checkout(new CheckoutRequest(matchId, List.of(bought)), fan.getId()).totalAmount())
                .isEqualByComparingTo(BASE_PRICE);
    }

    @Test
    void aZonePriceUpdateMovesBlocksWithTheirOwnPriceAlong() {
        Arena arena = newArena(
                new BlockSpec("A1", new BigDecimal("12.50"), false, false, List.of(new SeatRun(1, 1, 1))),
                new BlockSpec("A2", new BigDecimal("18.00"), true, false, List.of(new SeatRun(1, 1, 1))));
        Long matchId = newMatch(arena, MatchStatus.ON_SALE);
        assertThat(matchService.getMatchSeats(matchId)).extracting(MatchSeatResponse::price)
                .containsExactly(new BigDecimal("12.50"), new BigDecimal("18.00"));

        setPrice(matchId, arena, NEW_PRICE, newAdminActor());

        assertThat(matchService.getMatchSeats(matchId)).extracting(MatchSeatResponse::price)
                .containsExactly(new BigDecimal("22.50"), new BigDecimal("28.00"));
    }

    private void setPrice(Long matchId, Arena arena, BigDecimal price, AuthenticatedUser admin) {
        matchService.updatePriceZones(matchId, List.of(new PriceZoneRequest(arena.sectorId(), price)), admin);
    }
}
