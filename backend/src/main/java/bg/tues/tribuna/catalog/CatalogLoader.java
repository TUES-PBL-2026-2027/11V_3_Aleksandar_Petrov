package bg.tues.tribuna.catalog;

import bg.tues.tribuna.auth.User;
import bg.tues.tribuna.auth.UserRepository;
import bg.tues.tribuna.auth.UserRole;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.club.ClubService;
import bg.tues.tribuna.club.CreateClubRequest;
import bg.tues.tribuna.match.CreateMatchRequest;
import bg.tues.tribuna.match.MatchService;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.SeatRepository;
import bg.tues.tribuna.stadium.Sector;
import bg.tues.tribuna.stadium.SectorRepository;
import bg.tues.tribuna.stadium.StadiumService;
import bg.tues.tribuna.stadium.StadiumUploadRequest;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.ObjectReader;
import jakarta.persistence.EntityManager;
import org.hibernate.dialect.Dialect;
import org.hibernate.dialect.PostgreSQLDialect;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

/** Fills a database without clubs with the clubs, stadiums and matches of classpath:catalog. */
@Component
@ConditionalOnProperty(name = "tribuna.catalog.load", havingValue = "true", matchIfMissing = true)
public class CatalogLoader implements ApplicationRunner {

    private static final String CLUBS = "catalog/clubs.json";
    private static final String STADIUMS = "catalog/stadiums/";
    private static final String FAN_EMAIL = "demo.fan@example.com";
    private static final String FAN_NAME = "Демо Фен (измислен)";
    // not a BCrypt hash, so no password matches it
    private static final String NO_PASSWORD = "!";
    private static final Logger log = LoggerFactory.getLogger(CatalogLoader.class);

    private final ClubRepository clubRepository;
    private final ClubService clubService;
    private final StadiumService stadiumService;
    private final MatchService matchService;
    private final SectorRepository sectorRepository;
    private final SeatRepository seatRepository;
    private final UserRepository userRepository;
    private final EntityManager entityManager;
    private final ObjectReader reader;

    public CatalogLoader(
            ClubRepository clubRepository,
            ClubService clubService,
            StadiumService stadiumService,
            MatchService matchService,
            SectorRepository sectorRepository,
            SeatRepository seatRepository,
            UserRepository userRepository,
            EntityManager entityManager,
            ObjectMapper objectMapper
    ) {
        this.clubRepository = clubRepository;
        this.clubService = clubService;
        this.stadiumService = stadiumService;
        this.matchService = matchService;
        this.sectorRepository = sectorRepository;
        this.seatRepository = seatRepository;
        this.userRepository = userRepository;
        this.entityManager = entityManager;
        // the files are edited by hand: a misspelt field must not be skipped
        this.reader = objectMapper.reader().with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    }

    // one transaction: a start that dies halfway leaves the database empty, so the next one loads again
    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (clubRepository.count() > 0) {
            return;
        }
        long started = System.nanoTime();
        Map<String, Long> clubIds = loadClubs();
        Long fanId = userRepository.save(new User(FAN_EMAIL, NO_PASSWORD, FAN_NAME, UserRole.FAN, null)).getId();
        Resource[] files = stadiumFiles();
        for (Resource file : files) {
            String name = STADIUMS + file.getFilename();
            try {
                loadStadium(read(file, CatalogStadium.class), clubIds, fanId);
            } catch (RuntimeException ex) {
                throw new IllegalStateException(name + ": " + ex.getMessage(), ex);
            }
            // otherwise every seat of every stadium stays in memory until the commit
            entityManager.flush();
            entityManager.clear();
        }
        log.info("Catalog loaded: {} clubs, {} stadiums in {} s",
                clubIds.size(), files.length, (System.nanoTime() - started) / 1_000_000_000);
    }

    private Map<String, Long> loadClubs() {
        try {
            Map<String, Long> ids = new HashMap<>();
            Resource file = new PathMatchingResourcePatternResolver().getResource("classpath:" + CLUBS);
            for (CreateClubRequest club : read(file, CreateClubRequest[].class)) {
                ids.put(club.slug(), clubService.create(club).id());
            }
            return ids;
        } catch (RuntimeException ex) {
            throw new IllegalStateException(CLUBS + ": " + ex.getMessage(), ex);
        }
    }

    private void loadStadium(CatalogStadium stadium, Map<String, Long> clubIds, Long fanId) {
        CatalogStadium.CatalogMatch match = stadium.match();
        if (match == null || match.soldOut() == null) {
            throw new IllegalStateException("A stadium needs a match with a soldOut list");
        }
        Long homeId = clubId(clubIds, stadium.club());
        Long stadiumId = stadiumService.upload(new StadiumUploadRequest(
                homeId, stadium.slug(), stadium.name(), stadium.city(), stadium.sectors())).id();
        refreshStatistics();
        Long matchId = matchService.createMatch(new CreateMatchRequest(
                stadiumId, homeId, clubId(clubIds, match.away()), match.kickoffAt(), null, null)).id();
        matchService.sellSeats(matchId, takenSeatIds(stadiumId, stadium), userRepository.getReferenceById(fanId));
    }

    // a load that was killed leaves statistics saying the tables are empty, and postgres then plans the seat
    // queries for one row: minutes instead of seconds. only there: H2's ANALYZE commits the transaction
    private void refreshStatistics() {
        Dialect dialect = entityManager.getEntityManagerFactory().unwrap(SessionFactoryImplementor.class)
                .getJdbcServices().getDialect();
        if (dialect instanceof PostgreSQLDialect) {
            entityManager.createNativeQuery("ANALYZE").executeUpdate();
        }
    }

    private List<Long> takenSeatIds(Long stadiumId, CatalogStadium stadium) {
        List<Long> openSectorIds = sectorRepository.findByStadiumIdOrderById(stadiumId).stream()
                .filter(sector -> !sector.isClosed())
                .map(Sector::getId)
                .toList();
        Map<String, List<DemoCrowd.Place>> blocks = new LinkedHashMap<>();
        for (Seat seat : seatRepository.findBySectorIdIn(openSectorIds)) {
            blocks.computeIfAbsent(seat.getBlock().getCode(), code -> new ArrayList<>())
                    .add(new DemoCrowd.Place(seat.getId(), seat.getRowNum(), seat.getSeatNum()));
        }
        Set<String> soldOut = new HashSet<>(stadium.match().soldOut());
        if (!blocks.keySet().containsAll(soldOut)) {
            throw new IllegalStateException("soldOut names a block that is not in an open sector: " + soldOut);
        }
        Random random = new Random(stadium.slug().hashCode());
        List<Long> taken = new ArrayList<>();
        blocks.forEach((code, places) -> {
            if (soldOut.contains(code)) {
                places.forEach(place -> taken.add(place.id()));
            } else {
                taken.addAll(DemoCrowd.pick(places, random));
            }
        });
        return taken;
    }

    private static Long clubId(Map<String, Long> clubIds, String slug) {
        Long id = clubIds.get(slug);
        if (id == null) {
            throw new IllegalStateException("No such club in " + CLUBS + ": " + slug);
        }
        return id;
    }

    private static Resource[] stadiumFiles() {
        try {
            Resource[] files = new PathMatchingResourcePatternResolver().getResources("classpath:" + STADIUMS + "*.json");
            if (files.length == 0) {
                throw new IllegalStateException("No stadium files in " + STADIUMS);
            }
            Arrays.sort(files, Comparator.comparing(Resource::getFilename));
            return files;
        } catch (IOException ex) {
            throw new IllegalStateException("Cannot list " + STADIUMS, ex);
        }
    }

    private <T> T read(Resource file, Class<T> type) {
        try (InputStream in = file.getInputStream()) {
            return reader.forType(type).readValue(in);
        } catch (IOException ex) {
            throw new IllegalStateException("Cannot read the file: " + ex.getMessage(), ex);
        }
    }
}
