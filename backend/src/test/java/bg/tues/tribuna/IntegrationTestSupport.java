package bg.tues.tribuna;

import bg.tues.tribuna.auth.AuthenticatedUser;
import bg.tues.tribuna.auth.JwtTokenService;
import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRepository;
import bg.tues.tribuna.auth.UserRole;
import bg.tues.tribuna.booking.BookingService;
import bg.tues.tribuna.booking.CheckoutRequest;
import bg.tues.tribuna.booking.OrderResponse;
import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.match.CreateMatchRequest;
import bg.tues.tribuna.match.MatchSeat;
import bg.tues.tribuna.match.MatchSeatRepository;
import bg.tues.tribuna.match.MatchSeatResponse;
import bg.tues.tribuna.match.MatchService;
import bg.tues.tribuna.match.MatchStatus;
import bg.tues.tribuna.stadium.BlockSpec;
import bg.tues.tribuna.stadium.SeatRun;
import bg.tues.tribuna.stadium.SectorSpec;
import bg.tues.tribuna.stadium.StadiumService;
import bg.tues.tribuna.stadium.StadiumUploadRequest;
import jakarta.persistence.EntityManager;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.function.IntConsumer;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// shared seeding; names are unique because the database may already hold data
@SpringBootTest
@ActiveProfiles("test")
public abstract class IntegrationTestSupport {

    protected static final BigDecimal BASE_PRICE = new BigDecimal("10.00");
    protected static final String PASSWORD = "StrongPassword123";
    protected static final Duration UNTIL_KICKOFF = Duration.ofDays(1);
    protected static final long TIMEOUT_SECONDS = 30;
    // below H2's 2 s lock timeout
    protected static final long BLOCKED_MILLIS = 500;

    @Autowired
    protected ClubRepository clubRepository;
    @Autowired
    protected UserRepository userRepository;
    @Autowired
    protected MatchSeatRepository matchSeatRepository;
    @Autowired
    protected StadiumService stadiumService;
    @Autowired
    protected MatchService matchService;
    @Autowired
    protected BookingService bookingService;
    @Autowired
    protected JwtTokenService jwtTokenService;
    @Autowired
    protected TransactionTemplate transactionTemplate;
    @Autowired
    protected EntityManager entityManager;

    protected record Arena(Club club, Long stadiumId, Long sectorId) {
    }

    protected static String unique() {
        return UUID.randomUUID().toString().substring(0, 12);
    }

    protected Club newClub() {
        return clubRepository.save(new Club("club-" + unique(), "Club-" + unique(), "Sofia", 1, null));
    }

    protected User newUser(UserRole role, Club club) {
        return userRepository.save(new User(unique() + "@tribuna.bg", "unused-hash", "Test User", role, club));
    }

    protected User newFan() {
        return newUser(UserRole.FAN, null);
    }

    protected AuthenticatedUser actor(User user) {
        return new AuthenticatedUser(user.getId(), user.getEmail(), user.getRole());
    }

    protected AuthenticatedUser newAdminActor() {
        return actor(newUser(UserRole.ADMIN, null));
    }

    protected String bearer(User user) {
        return "Bearer " + jwtTokenService.generateToken(user);
    }

    protected static BlockSpec block(String code, int rows, int seatsPerRow) {
        return new BlockSpec(code, null, false, false,
                IntStream.rangeClosed(1, rows).mapToObj(row -> new SeatRun(row, 1, seatsPerRow)).toList());
    }

    protected static SectorSpec sector(String code, boolean closed, BlockSpec... blocks) {
        return new SectorSpec(code, "Sector " + code, BASE_PRICE, closed, false, Arrays.asList(blocks));
    }

    protected Arena newArena(BlockSpec... blocks) {
        return newArenaOf(sector("A", false, blocks));
    }

    protected Arena newArenaOf(SectorSpec... sectors) {
        Club club = newClub();
        Long stadiumId = stadiumService.upload(new StadiumUploadRequest(club.getId(), "arena-" + unique(),
                "Arena-" + unique(), "Sofia", Arrays.asList(sectors))).id();
        return new Arena(club, stadiumId, stadiumService.getSectors(stadiumId).get(0).id());
    }

    protected Long newMatch(Arena arena, MatchStatus status) {
        return matchService.createMatch(new CreateMatchRequest(arena.stadiumId(), arena.club().getId(), newClub().getId(),
                Instant.now().plus(UNTIL_KICKOFF), status, null), newAdminActor()).id();
    }

    protected Long newMatchOnSale(int seats) {
        return newMatch(newArena(block("A1", 1, seats)), MatchStatus.ON_SALE);
    }

    protected List<Long> seatIds(Long matchId) {
        return matchService.getMatchSeats(matchId).stream().map(MatchSeatResponse::id).sorted().toList();
    }

    protected MatchSeat seat(Long matchSeatId) {
        return matchSeatRepository.findById(matchSeatId).orElseThrow();
    }

    protected OrderResponse buy(Long matchId, Long matchSeatId, User buyer) {
        bookingService.holdSeat(matchId, matchSeatId, buyer.getId());
        return bookingService.checkout(new CheckoutRequest(matchId, List.of(matchSeatId)), buyer.getId());
    }

    protected void moveKickoffToThePast(Long matchId) {
        transactionTemplate.executeWithoutResult(status -> entityManager
                .createQuery("update Match m set m.kickoffAt = :past, m.slotKickoffAt = :past where m.id = :id")
                .setParameter("past", Instant.now().minus(UNTIL_KICKOFF))
                .setParameter("id", matchId)
                .executeUpdate());
    }

    protected void expireHold(Long matchSeatId) {
        transactionTemplate.executeWithoutResult(status -> entityManager
                .createQuery("update MatchSeat m set m.holdExpiresAt = :past where m.id = :id")
                .setParameter("past", Instant.now().minusSeconds(1))
                .setParameter("id", matchSeatId)
                .executeUpdate());
    }

    /**
     * Runs second on another thread while first's transaction is still open, then commits first.
     * Fails unless second has to wait for that commit; returns what second threw, or null.
     */
    protected Throwable runAgainstOpenTransaction(Runnable first, Runnable second) throws Exception {
        ExecutorService executor = Executors.newSingleThreadExecutor();
        try {
            Future<?> blocked = transactionTemplate.execute(status -> {
                first.run();
                Future<?> future = executor.submit(second);
                assertThatThrownBy(() -> future.get(BLOCKED_MILLIS, TimeUnit.MILLISECONDS))
                        .isInstanceOf(TimeoutException.class);
                return future;
            });
            blocked.get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
            return null;
        } catch (ExecutionException ex) {
            return ex.getCause();
        } finally {
            executor.shutdownNow();
        }
    }

    /** Starts all threads at once; returns one entry per thread: null for success, else what it threw. */
    protected static List<Throwable> race(int threads, IntConsumer action) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch start = new CountDownLatch(1);
        try {
            List<Future<Throwable>> futures = new ArrayList<>(threads);
            for (int i = 0; i < threads; i++) {
                int thread = i;
                futures.add(executor.submit(() -> {
                    try {
                        ready.countDown();
                        start.await();
                        action.accept(thread);
                        return null;
                    } catch (Throwable ex) {
                        return ex;
                    }
                }));
            }
            assertThat(ready.await(TIMEOUT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<Throwable> outcomes = new ArrayList<>(threads);
            for (Future<Throwable> future : futures) {
                outcomes.add(future.get(TIMEOUT_SECONDS, TimeUnit.SECONDS));
            }
            return outcomes;
        } finally {
            executor.shutdownNow();
        }
    }
}
