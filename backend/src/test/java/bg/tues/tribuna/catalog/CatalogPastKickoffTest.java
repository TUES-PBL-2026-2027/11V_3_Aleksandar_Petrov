package bg.tues.tribuna.catalog;

import bg.tues.tribuna.TribunaApplication;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CatalogPastKickoffTest {

    private static final String DATABASE =
            "jdbc:h2:mem:pastkickoff;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1";

    @TestConfiguration
    static class AfterTheMatches {
        @Bean
        @Primary
        Clock lateClock() {
            return Clock.fixed(Instant.parse("2028-01-01T00:00:00Z"), ZoneOffset.UTC);
        }
    }

    @Test
    void aKickoffInThePastStopsTheStartAndLeavesNothingBehind() {
        SpringApplicationBuilder application = new SpringApplicationBuilder(TribunaApplication.class, AfterTheMatches.class)
                .profiles("test");

        assertThatThrownBy(() -> application.run(
                "--server.port=0", "--tribuna.catalog.load=true", "--spring.datasource.url=" + DATABASE))
                .hasMessage("catalog/stadiums/aleksandar-shalamanov.json: Match kickoff time must be in the future");

        JdbcTemplate jdbc = new JdbcTemplate(new DriverManagerDataSource(DATABASE, "sa", ""));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM clubs", Long.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM stadiums", Long.class)).isZero();
    }
}
