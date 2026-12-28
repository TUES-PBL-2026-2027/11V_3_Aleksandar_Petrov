package bg.tues.tribuna;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRole;
import bg.tues.tribuna.booking.CheckoutRequest;
import bg.tues.tribuna.match.MatchStatus;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ClubAccessIntegrationTest extends ApiTestSupport {

    @Test
    void organizerManagesTheirOwnClub() throws Exception {
        Arena arena = newArena(block("A1", 1, 1));
        String organizer = bearer(newUser(UserRole.ORGANIZER, arena.club()));
        Long matchId = newMatch(arena, MatchStatus.SCHEDULED);

        createMatch(organizer, arena).andExpect(status().isCreated());
        updatePrice(organizer, matchId, arena).andExpect(status().isOk());
        updateStatus(organizer, matchId, MatchStatus.ON_SALE).andExpect(status().isOk());
        String qrCode = buy(matchId, seatIds(matchId).get(0), newFan()).tickets().get(0).qrCode();
        stats(organizer, matchId).andExpect(status().isOk());
        checkIn(organizer, qrCode).andExpect(status().isOk());
    }

    @Test
    void organizerCannotTouchAnotherClubsMatch() throws Exception {
        Arena arena = newArena(block("A1", 1, 1));
        String outsider = bearer(newUser(UserRole.ORGANIZER, newClub()));
        Long matchId = newMatch(arena, MatchStatus.ON_SALE);
        String qrCode = buy(matchId, seatIds(matchId).get(0), newFan()).tickets().get(0).qrCode();

        createMatch(outsider, arena).andExpect(status().isForbidden());
        updatePrice(outsider, matchId, arena).andExpect(status().isForbidden());
        updateStatus(outsider, matchId, MatchStatus.CANCELLED).andExpect(status().isForbidden());
        stats(outsider, matchId).andExpect(status().isForbidden());
        checkIn(outsider, qrCode).andExpect(status().isForbidden());
    }

    @Test
    void onlyAnAdminArrangesAMatchInAnotherClubsStadium() throws Exception {
        Arena arena = newArena(block("A1", 1, 1));
        Club visitor = newClub();
        Arena foreign = new Arena(visitor, arena.stadiumId(), arena.sectorId());

        createMatch(bearer(newUser(UserRole.ORGANIZER, visitor)), foreign).andExpect(status().isForbidden());
        createMatch(bearer(newUser(UserRole.ADMIN, null)), foreign).andExpect(status().isCreated());
    }

    @Test
    void overviewIsForAdminsOnly() throws Exception {
        String organizer = bearer(newUser(UserRole.ORGANIZER, newClub()));
        String admin = bearer(newUser(UserRole.ADMIN, null));

        send(get("/api/stats/overview"), organizer).andExpect(status().isForbidden());
        send(get("/api/stats/overview"), admin).andExpect(status().isOk());
    }

    @Test
    void statusFollowsTheAllowedPath() throws Exception {
        Long matchId = newMatch(newArena(block("A1", 1, 1)), MatchStatus.SCHEDULED);
        String admin = bearer(newUser(UserRole.ADMIN, null));

        updateStatus(admin, matchId, MatchStatus.ON_SALE).andExpect(status().isOk());
        updateStatus(admin, matchId, MatchStatus.FINISHED).andExpect(status().isOk());
        updateStatus(admin, matchId, MatchStatus.ON_SALE).andExpect(status().isConflict());
    }

    @Test
    void fanCannotChangeStatus() throws Exception {
        Long matchId = newMatch(newArena(block("A1", 1, 1)), MatchStatus.SCHEDULED);

        updateStatus(bearer(newFan()), matchId, MatchStatus.ON_SALE).andExpect(status().isForbidden());
    }

    @Test
    void holdAfterKickoffIsRejected() throws Exception {
        Long matchId = newMatchOnSale(1);
        Long seatId = seatIds(matchId).get(0);
        moveKickoffToThePast(matchId);

        send(json(post("/api/matches/{id}/holds", matchId), Map.of("matchSeatId", seatId)), bearer(newFan()))
                .andExpect(status().isBadRequest());
    }

    @Test
    void checkoutAfterKickoffIsRejected() throws Exception {
        Long matchId = newMatchOnSale(1);
        Long seatId = seatIds(matchId).get(0);
        User fan = newFan();
        bookingService.holdSeat(matchId, seatId, fan.getId());
        moveKickoffToThePast(matchId);

        send(json(post("/api/orders/checkout"), new CheckoutRequest(matchId, List.of(seatId))), bearer(fan))
                .andExpect(status().isBadRequest());
    }

    private ResultActions createMatch(String token, Arena arena) throws Exception {
        return send(json(post("/api/matches"), Map.of(
                "stadiumId", arena.stadiumId(),
                "homeClubId", arena.club().getId(),
                "awayClubId", newClub().getId(),
                "kickoffAt", Instant.now().plus(UNTIL_KICKOFF).toString())), token);
    }

    private ResultActions updatePrice(String token, Long matchId, Arena arena) throws Exception {
        return send(json(put("/api/matches/{id}/price-zones", matchId),
                List.of(Map.of("sectorId", arena.sectorId(), "price", BASE_PRICE))), token);
    }

    private ResultActions updateStatus(String token, Long matchId, MatchStatus next) throws Exception {
        return send(json(patch("/api/matches/{id}/status", matchId), Map.of("status", next)), token);
    }

    private ResultActions stats(String token, Long matchId) throws Exception {
        return send(get("/api/stats/matches/{id}", matchId), token);
    }

    private ResultActions checkIn(String token, String qrCode) throws Exception {
        return send(json(post("/api/tickets/check-in"), Map.of("qrCode", qrCode)), token);
    }
}
