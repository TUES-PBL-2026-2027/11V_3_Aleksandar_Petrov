package bg.tues.tribuna;

import bg.tues.tribuna.auth.UserRole;
import bg.tues.tribuna.match.MatchStatus;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Queue;
import java.util.concurrent.ConcurrentLinkedQueue;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class InputValidationIntegrationTest extends ApiTestSupport {

    private static final String BLOCK = "{\"code\":\"A1\",\"seats\":[[1,1,1]]}";

    @Test
    void badNumbersAndNullsAreBadRequests() throws Exception {
        Arena arena = newArena(block("A1", 1, 1));
        Long matchId = newMatch(arena, MatchStatus.ON_SALE);
        String admin = bearer(newUser(UserRole.ADMIN, null));

        assertBadRequest(json(post("/api/matches/{id}/holds", matchId),
                "{\"matchSeatId\":%d.7}".formatted(seatIds(matchId).get(0))), bearer(newFan()));
        assertBadRequest(json(patch("/api/matches/{id}/status", matchId), "{\"status\":3}"), admin);
        assertBadRequest(json(put("/api/matches/{id}/price-zones", matchId), "[null]"), admin);
        assertBadRequest(json(put("/api/matches/{id}/price-zones", matchId),
                "[{\"sectorId\":%d,\"price\":10000.01}]".formatted(arena.sectorId())), admin);
        assertBadRequest(json(post("/api/matches"), """
                {"stadiumId":%d,"homeClubId":%d,"awayClubId":%d,"kickoffAt":"2100-01-01T00:00:00Z","priceZones":[null]}
                """.formatted(arena.stadiumId(), arena.club().getId(), newClub().getId())), admin);
    }

    @Test
    void badStadiumUploadsAreBadRequests() throws Exception {
        Long clubId = newClub().getId();
        String admin = bearer(newUser(UserRole.ADMIN, null));
        String code = "x".repeat(17);

        for (String sectors : new String[]{
                "null",
                sector("A", "Sector A", "10", "null"),
                sector("A", "x".repeat(101), "10", BLOCK),
                sector(code, "Sector A", "10", BLOCK),
                sector("A", "Sector A", "10", BLOCK.replace("A1", "x".repeat(33))),
                sector("A", "Sector A", "10000.01", BLOCK),
                sector("A", "Sector A", "10", BLOCK.replace("[1,1,1]", "[1,1,1001]")),
                sector("A", "Sector A", "10", BLOCK.replace("[1,1,1]", "[1,2,1]")),
                sector("A", "Sector A", "10", BLOCK.replace("[1,1,1]", "[1,1,5],[1,5,6]")),
                sector("A", "Sector A", "10", BLOCK.replace("[1,1,1]", "[1,1]")),
                sector("A", "Sector A", "10", BLOCK.replace("[1,1,1]", "[1,1,1,4]")),
                sector("A", "Sector A", "10", BLOCK.replace("[1,1,1]", "")),
                sector("A", "Sector A", "10", BLOCK.replace("[1,1,1]", "[1001,1,2000000000]"))}) {
            assertBadRequest(upload(clubId, "Arena", sectors), admin);
        }
        assertBadRequest(upload(clubId, "x".repeat(161), sector("A", "Sector A", "10", BLOCK)), admin);
    }

    @Test
    void slugsAndLeaguesAreChecked() throws Exception {
        String admin = bearer(newUser(UserRole.ADMIN, null));
        String slug = "ok-" + unique();

        for (String bad : new String[]{"\"slug\":\"a b\",\"league\":1", "\"league\":1",
                "\"slug\":\"%s\"".formatted(slug), "\"slug\":\"%s\",\"league\":3".formatted(slug)}) {
            assertBadRequest(club(bad), admin);
        }
        send(club("\"slug\":\"%s\",\"league\":2".formatted(slug)), admin).andExpect(status().isCreated());
        send(club("\"slug\":\"%s\",\"league\":1".formatted(slug)), admin).andExpect(status().isConflict());
        // slugs are exact, like the database constraint and the lookup by slug
        send(club("\"slug\":\"%s\",\"league\":1".formatted(slug.toUpperCase())), admin).andExpect(status().isCreated());

        Long clubId = newClub().getId();
        String stadium = "{\"clubId\":%d,\"slug\":\"%s\",\"name\":\"Arena\",\"city\":\"Sofia\",\"sectors\":[%s]}"
                .formatted(clubId, slug, sector("A", "Sector A", "10", BLOCK));
        send(json(post("/api/stadiums"), stadium), admin).andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value(slug))
                .andExpect(jsonPath("$.clubSlug").isString());
        send(json(post("/api/stadiums"), stadium), admin).andExpect(status().isConflict());
        send(json(post("/api/stadiums"), stadium.replace(slug, slug.toUpperCase())), admin)
                .andExpect(status().isCreated());
    }

    @Test
    void parallelCreationsOfOneSlugGiveOneConflict() throws Exception {
        String admin = bearer(newUser(UserRole.ADMIN, null));
        String slug = "race-" + unique();
        Queue<Integer> statuses = new ConcurrentLinkedQueue<>();

        List<Throwable> failures = race(2, thread -> {
            try {
                statuses.add(statusOf(club("\"slug\":\"%s\",\"league\":1".formatted(slug)), admin));
            } catch (Exception ex) {
                throw new IllegalStateException(ex);
            }
        });

        assertThat(failures).containsOnlyNulls();
        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
    }

    private MockHttpServletRequestBuilder club(String slugAndLeague) {
        return json(post("/api/clubs"), "{\"name\":\"C-%s\",\"city\":\"Sofia\",%s}".formatted(unique(), slugAndLeague));
    }

    @Test
    void passwordBeyondBcryptsLimitIsABadRequest() throws Exception {
        // 37 characters, 73 bytes
        assertBadRequest(register(unique() + "@tribuna.bg", "я".repeat(36) + "a"), "");
    }

    @Test
    void registeringAnEmailTwiceIsAConflict() throws Exception {
        String email = unique() + "@tribuna.bg";

        mockMvc.perform(register(email, PASSWORD)).andExpect(status().isCreated());
        mockMvc.perform(register(email.toUpperCase(), PASSWORD)).andExpect(status().isConflict());
    }

    private MockHttpServletRequestBuilder register(String email, String password) {
        return json(post("/api/auth/register"),
                "{\"email\":\"%s\",\"password\":\"%s\",\"fullName\":\"Fan\"}".formatted(email, password));
    }

    private static String sector(String code, String name, String price, String block) {
        return "{\"code\":\"%s\",\"name\":\"%s\",\"basePrice\":%s,\"blocks\":[%s]}".formatted(code, name, price, block);
    }

    private MockHttpServletRequestBuilder upload(Long clubId, String name, String sector) {
        return json(post("/api/stadiums"),
                "{\"clubId\":%d,\"slug\":\"s-%s\",\"name\":\"%s\",\"city\":\"Sofia\",\"sectors\":[%s]}"
                        .formatted(clubId, unique(), name, sector));
    }

    private void assertBadRequest(MockHttpServletRequestBuilder request, String token) throws Exception {
        send(request, token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Bad Request"))
                .andExpect(jsonPath("$.message").isString())
                .andExpect(jsonPath("$.details").isArray())
                .andExpect(jsonPath("$.timestamp").exists());
    }
}
