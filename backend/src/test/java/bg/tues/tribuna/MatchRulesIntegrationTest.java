package bg.tues.tribuna;

import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRole;
import bg.tues.tribuna.booking.CheckoutRequest;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.match.SeatStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.concurrent.ConcurrentLinkedQueue;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

class MatchRulesIntegrationTest extends ApiTestSupport {

    // enough seats that two parallel creations really overlap
    private static final int SEATS_PER_ROW = 500;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private String admin;

    @BeforeEach
    void logIn() {
        admin = bearer(newUser(UserRole.ADMIN, null));
    }

    @Test
    void oneStadiumHostsOneMatchAtATime() throws Exception {
        Arena arena = newArena(block("A1", 1, 1));
        Instant kickoff = tomorrow();
        Long matchId = newMatchAt(arena, kickoff);

        assertThat(createMatch(arena, kickoff, MatchStatus.ON_SALE)).isEqualTo(409);

        matchService.updateStatus(matchId, MatchStatus.CANCELLED, newAdminActor());
        assertThat(createMatch(arena, kickoff, MatchStatus.ON_SALE)).isEqualTo(201);
    }

    @Test
    void parallelCreationsOfOneMatchGiveOneConflict() throws Exception {
        Arena arena = newArena(block("A1", 1, SEATS_PER_ROW));
        Instant kickoff = tomorrow();
        Queue<Integer> statuses = new ConcurrentLinkedQueue<>();

        List<Throwable> failures = race(2, thread -> {
            try {
                statuses.add(createMatch(arena, kickoff, MatchStatus.ON_SALE));
            } catch (Exception ex) {
                throw new IllegalStateException(ex);
            }
        });

        assertThat(failures).containsOnlyNulls();
        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
    }

    @Test
    void aStadiumWithOnlyClosedSectorsGetsNoMatch() throws Exception {
        Arena arena = newArenaOf(sector("A", true, block("A1", 1, 1)));

        assertThat(createMatch(arena, tomorrow(), MatchStatus.ON_SALE)).isEqualTo(400);
    }

    @Test
    void newMatchCannotBeFinishedOrInThePast() throws Exception {
        Arena arena = newArena(block("A1", 1, 1));

        assertThat(createMatch(arena, tomorrow(), MatchStatus.FINISHED)).isEqualTo(400);
        assertThat(createMatch(arena, Instant.now().minus(UNTIL_KICKOFF), MatchStatus.ON_SALE)).isEqualTo(400);
    }

    @Test
    void checkoutWaitsForACancellationAndThenFails() throws Exception {
        Long matchId = newMatchOnSale(1);
        Long seatId = seatIds(matchId).get(0);
        User fan = newFan();
        bookingService.holdSeat(matchId, seatId, fan.getId());

        Throwable failure = runAgainstOpenTransaction(
                () -> matchService.updateStatus(matchId, MatchStatus.CANCELLED, newAdminActor()),
                () -> bookingService.checkout(new CheckoutRequest(matchId, List.of(seatId)), fan.getId()));

        assertThat(failure).isInstanceOf(DomainException.class);
        assertThat(seat(seatId).getStatus()).isEqualTo(SeatStatus.HELD);
    }

    @Test
    void checkInOnACancelledMatchIsAConflict() throws Exception {
        Long matchId = newMatchOnSale(1);
        String qrCode = buy(matchId, seatIds(matchId).get(0), newFan()).tickets().get(0).qrCode();
        matchService.updateStatus(matchId, MatchStatus.CANCELLED, newAdminActor());

        assertThat(statusOf(json(post("/api/tickets/check-in"), Map.of("qrCode", qrCode)), admin)).isEqualTo(409);
    }

    @Test
    void holderReleasesTheirSeatOverHttp() throws Exception {
        Long matchId = newMatchOnSale(1);
        Long seatId = seatIds(matchId).get(0);
        User fan = newFan();
        bookingService.holdSeat(matchId, seatId, fan.getId());

        assertThat(statusOf(delete("/api/matches/{id}/holds/{seat}", matchId, seatId), bearer(fan))).isEqualTo(204);
        assertThat(seat(seatId).getStatus()).isEqualTo(SeatStatus.FREE);
    }

    @Test
    void databaseRejectsImpossibleSeatStates() {
        Long seatId = seatIds(newMatchOnSale(1)).get(0);
        Long fanId = newFan().getId();

        for (String change : List.of(
                "status = 'HELD'",
                "status = 'SOLD'",
                "held_by_user_id = " + fanId,
                "status = 'HELD', held_by_user_id = " + fanId + ", hold_expires_at = CURRENT_TIMESTAMP")) {
            assertThatThrownBy(() -> jdbcTemplate.update("UPDATE match_seats SET " + change + " WHERE id = ?", seatId))
                    .as(change).isInstanceOf(DataIntegrityViolationException.class);
        }
    }

    private static Instant tomorrow() {
        return Instant.now().plus(UNTIL_KICKOFF).truncatedTo(ChronoUnit.SECONDS);
    }

    private Long newMatchAt(Arena arena, Instant kickoff) throws Exception {
        String body = send(matchRequest(arena, kickoff, MatchStatus.ON_SALE), admin).andReturn()
                .getResponse().getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }

    private int createMatch(Arena arena, Instant kickoff, MatchStatus status) throws Exception {
        return statusOf(matchRequest(arena, kickoff, status), admin);
    }

    private MockHttpServletRequestBuilder matchRequest(
            Arena arena, Instant kickoff, MatchStatus status) throws Exception {
        return json(post("/api/matches"), Map.of(
                "stadiumId", arena.stadiumId(),
                "homeClubId", arena.club().getId(),
                "awayClubId", newClub().getId(),
                "kickoffAt", kickoff.toString(),
                "status", status));
    }
}
