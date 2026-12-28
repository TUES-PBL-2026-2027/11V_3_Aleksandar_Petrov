package bg.tues.tribuna.catalog;

import bg.tues.tribuna.auth.AuthService;
import bg.tues.tribuna.auth.LoginRequest;
import bg.tues.tribuna.club.ClubRepository;
import bg.tues.tribuna.common.UnauthorizedException;
import bg.tues.tribuna.match.MatchRepository;
import bg.tues.tribuna.stadium.BlockRepository;
import bg.tues.tribuna.stadium.SeatRepository;
import bg.tues.tribuna.stadium.SectorRepository;
import bg.tues.tribuna.stadium.StadiumRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.io.IOException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The real catalog, loaded at start into a database of its own. */
@SpringBootTest(properties = {
        "tribuna.catalog.load=true",
        "spring.datasource.url=jdbc:h2:mem:catalog;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH"
})
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Import(CatalogLoaderIntegrationTest.BeforeTheMatches.class)
@DirtiesContext
class CatalogLoaderIntegrationTest {

    // the catalog's kickoffs are fixed dates; without this the test would fail once they have passed
    @TestConfiguration
    static class BeforeTheMatches {
        @Bean
        @Primary
        Clock catalogClock() {
            return Clock.fixed(Instant.parse("2027-01-01T00:00:00Z"), ZoneOffset.UTC);
        }
    }

    @Autowired
    private CatalogLoader loader;
    @Autowired
    private ClubRepository clubRepository;
    @Autowired
    private StadiumRepository stadiumRepository;
    @Autowired
    private SectorRepository sectorRepository;
    @Autowired
    private BlockRepository blockRepository;
    @Autowired
    private SeatRepository seatRepository;
    @Autowired
    private MatchRepository matchRepository;
    @Autowired
    private AuthService authService;
    @Autowired
    private EntityManager entityManager;
    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fillsAnEmptyDatabaseOnce() throws Exception {
        assertThat(counts()).containsExactly(34L, 26L, 110L, 607L, 306_807L, 26L);

        loader.run(new DefaultApplicationArguments());

        assertThat(counts()).containsExactly(34L, 26L, 110L, 607L, 306_807L, 26L);
    }

    @Test
    void takenSeatsFollowTheCatalog() throws IOException {
        List<Object[]> blocks = entityManager.createQuery("""
                SELECT st.slug, b.code, sector.closed, COUNT(s), COUNT(ms),
                       SUM(CASE WHEN ms.status = bg.tues.tribuna.match.SeatStatus.SOLD THEN 1 ELSE 0 END)
                FROM Seat s
                JOIN s.block b
                JOIN b.sector sector
                JOIN sector.stadium st
                LEFT JOIN MatchSeat ms ON ms.seat = s
                GROUP BY st.slug, b.code, sector.closed
                """, Object[].class).getResultList();

        for (Object[] row : blocks) {
            String block = row[0] + " " + row[1];
            long seats = (Long) row[3];
            long onSale = (Long) row[4];
            long sold = ((Number) row[5]).longValue();
            if ((Boolean) row[2]) {
                assertThat(onSale).as(block).isZero();
                continue;
            }
            assertThat(onSale).as(block).isEqualTo(seats);
            if (soldOut((String) row[0]).contains((String) row[1])) {
                assertThat(sold).as(block).isEqualTo(seats);
            } else if (seats >= 20) {
                assertThat((double) sold / seats).as(block).isBetween(0.14, 0.36);
            } else {
                assertThat(sold).as(block).isLessThan(seats);
            }
        }
    }

    @Test
    void theSiteSeesTheComingMatch() throws Exception {
        JsonNode response = objectMapper.readTree(mockMvc.perform(get("/api/matches/current").param("stadium", "yantra"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());

        assertThat(response.at("/match/homeClubSlug").asText()).isEqualTo("yantra");
        assertThat(response.at("/match/awayClubSlug").asText()).isEqualTo("hebar");
        for (JsonNode sector : response.get("sectors")) {
            for (JsonNode block : sector.get("blocks")) {
                assertThat(block.get("price").decimalValue())
                        .as(block.get("code").asText())
                        .isEqualByComparingTo(sector.get("code").asText().equals("A") ? "10" : "4");
            }
        }
        assertThat(response.get("taken").has("B-3")).isTrue();
    }

    @Test
    void nobodyCanSignInAsTheDemoFan() {
        assertThatThrownBy(() -> authService.login(new LoginRequest("demo.fan@example.com", "!")))
                .isInstanceOf(UnauthorizedException.class);
    }

    private List<Long> counts() {
        return List.of(clubRepository.count(), stadiumRepository.count(), sectorRepository.count(),
                blockRepository.count(), seatRepository.count(), matchRepository.count());
    }

    private Set<String> soldOut(String slug) throws IOException {
        try (var in = getClass().getResourceAsStream("/catalog/stadiums/" + slug + ".json")) {
            return Set.copyOf(objectMapper.readValue(in, CatalogStadium.class).match().soldOut());
        }
    }
}
