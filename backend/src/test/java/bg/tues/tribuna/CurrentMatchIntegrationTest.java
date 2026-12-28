package bg.tues.tribuna;

import bg.tues.tribuna.match.CreateMatchRequest;
import bg.tues.tribuna.match.MatchSeatResponse;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.match.PriceZoneRequest;
import bg.tues.tribuna.stadium.BlockSpec;
import bg.tues.tribuna.stadium.SeatRun;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CurrentMatchIntegrationTest extends ApiTestSupport {

    @Test
    void pricesAndTakenRunsOfTheNextMatchOnSale() throws Exception {
        Arena arena = newArenaOf(
                sector("A", false,
                        new BlockSpec("A-1", new BigDecimal("14"), false, false,
                                List.of(new SeatRun(2, 5, 6), new SeatRun(1, 1, 4))),
                        block("A-2", 1, 2)),
                sector("B", true,
                        new BlockSpec("B-1", new BigDecimal("11"), false, true, List.of()),
                        new BlockSpec("B-2", null, true, false, List.of(new SeatRun(1, 1, 1)))));
        newMatch(arena, MatchStatus.SCHEDULED);
        Long matchId = newMatch(arena, MatchStatus.ON_SALE);
        String slug = slugOf(arena);
        List<MatchSeatResponse> seats = matchService.getMatchSeats(matchId);
        // the closed sector gets no seats and no price zone
        assertThat(seats).extracting(MatchSeatResponse::blockCode).containsOnly("A-1", "A-2");
        assertThat(seats).hasSize(8);

        buy(matchId, seats.get(0).id(), newFan());
        bookingService.holdSeat(matchId, seats.get(1).id(), newFan().getId());
        bookingService.holdSeat(matchId, seats.get(3).id(), newFan().getId());
        bookingService.holdSeat(matchId, seats.get(4).id(), newFan().getId());
        expireHold(seats.get(4).id());
        matchService.updatePriceZones(matchId,
                List.of(new PriceZoneRequest(arena.sectorId(), new BigDecimal("20"))), newAdminActor());

        String body = mockMvc.perform(get("/api/matches/current").param("stadium", slug))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.match.id").value(matchId))
                .andExpect(jsonPath("$.match.stadiumSlug").value(slug))
                .andExpect(jsonPath("$.match.homeClubSlug").value(arena.club().getSlug()))
                .andExpect(jsonPath("$.match.awayClubSlug").isString())
                .andReturn().getResponse().getContentAsString();
        JsonNode response = objectMapper.readTree(body);

        assertThat(response.get("taken")).isEqualTo(objectMapper.readTree("{\"A-1\":[[1,1,2],[1,4,4]]}"));
        // zone 20: A-1 keeps its 4 above the base, B stays at its own plain prices
        assertThat(response.get("sectors")).isEqualTo(objectMapper.readTree("""
                [{"code":"A","name":"Sector A","closed":false,"guests":false,"blocks":[
                    {"code":"A-1","price":24.00,"vip":false,"standing":false},
                    {"code":"A-2","price":20.00,"vip":false,"standing":false}]},
                 {"code":"B","name":"Sector B","closed":true,"guests":false,"blocks":[
                    {"code":"B-1","price":11.00,"vip":false,"standing":true},
                    {"code":"B-2","price":15.00,"vip":true,"standing":false}]}]
                """));
    }

    @Test
    void sectorsListTheirBlocksInUploadOrderWithoutAMatch() throws Exception {
        Arena arena = newArenaOf(
                sector("A", false, block("A-2", 1, 1), block("A-1", 1, 1)),
                sector("B", true, new BlockSpec("B-1", null, true, true, List.of(new SeatRun(1, 1, 1)))));

        String body = mockMvc.perform(get("/api/stadiums/{id}/sectors", arena.stadiumId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].blocks[*].code").value(org.hamcrest.Matchers.contains("A-2", "A-1")))
                .andReturn().getResponse().getContentAsString();

        assertThat(objectMapper.readTree(body).get(1).get("blocks"))
                .isEqualTo(objectMapper.readTree("[{\"code\":\"B-1\",\"vip\":true,\"standing\":true}]"));
    }

    @Test
    void noComingMatchOnSaleIsNotFound() throws Exception {
        Arena arena = newArena(block("A1", 1, 1));
        newMatch(arena, MatchStatus.SCHEDULED);
        moveKickoffToThePast(newMatch(arena, MatchStatus.ON_SALE));

        for (String slug : new String[]{slugOf(arena), "no-such-stadium"}) {
            mockMvc.perform(get("/api/matches/current").param("stadium", slug)).andExpect(status().isNotFound());
        }
    }

    @Test
    void theEarliestKickoffWinsNotTheFirstCreated() {
        Arena arena = newArena(block("A1", 1, 1));
        newMatchIn(arena, Duration.ofDays(2));
        Long sooner = newMatchIn(arena, Duration.ofDays(1));

        assertThat(matchService.getCurrent(slugOf(arena)).match().details().id()).isEqualTo(sooner);
    }

    private Long newMatchIn(Arena arena, Duration untilKickoff) {
        return matchService.createMatch(new CreateMatchRequest(arena.stadiumId(), arena.club().getId(),
                newClub().getId(), Instant.now().plus(untilKickoff), MatchStatus.ON_SALE, null)).id();
    }

    private String slugOf(Arena arena) {
        return stadiumService.getById(arena.stadiumId()).slug();
    }
}
