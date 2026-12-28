package bg.tues.tribuna;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import javax.sql.DataSource;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;

class SchemaUpgradeTest {

    @Test
    void v2CarriesOverTheRowsOfV1() {
        JdbcTemplate jdbc = v1Database("upgrade");
        for (String insert : new String[]{
                "INSERT INTO clubs (name, city, created_at) VALUES ('C', 'Sofia', CURRENT_TIMESTAMP)",
                "INSERT INTO stadiums (club_id, name, city, capacity, layout_json, created_at) "
                        + "VALUES (1, 'S', 'Sofia', 4, '{}', CURRENT_TIMESTAMP)",
                "INSERT INTO sectors (stadium_id, code, name, base_price) VALUES (1, 'A', 'A', 10), (1, 'VIP', 'V', 30)",
                "INSERT INTO seats (id, sector_id, block_code, row_num, seat_num, is_standing) VALUES "
                        + "(1, 1, 'A1', 1, 1, FALSE), (2, 1, 'A1', 1, 2, FALSE), (3, 1, 'vip2', 1, 1, TRUE), "
                        + "(4, 2, 'L1', 1, 1, FALSE)",
                "INSERT INTO matches (stadium_id, home_club_id, away_club_id, kickoff_at, status, created_at) "
                        + "SELECT 1, 1, c.id, CURRENT_TIMESTAMP, 'CANCELLED', CURRENT_TIMESTAMP FROM "
                        + "(SELECT id FROM FINAL TABLE (INSERT INTO clubs (name, city, created_at) "
                        + "VALUES ('D', 'Sofia', CURRENT_TIMESTAMP))) c",
                "INSERT INTO match_seats (id, match_id, seat_id, price, status) VALUES (1, 1, 3, 15, 'FREE')"}) {
            jdbc.execute(insert);
        }

        upgrade(jdbc);

        assertThat(jdbc.queryForList("SELECT slug || ':' || league FROM clubs ORDER BY id", String.class))
                .containsExactly("club-1:1", "club-2:1");
        assertThat(jdbc.queryForObject("SELECT slug FROM stadiums", String.class)).isEqualTo("stadium-1");
        assertThat(jdbc.queryForList("""
                SELECT b.code, b.is_vip, b.is_standing, b.surcharge, COUNT(*) AS seats
                FROM blocks b JOIN seats s ON s.block_id = b.id
                GROUP BY b.id, b.code, b.is_vip, b.is_standing, b.surcharge ORDER BY b.id
                """))
                .extracting(row -> row.get("code"), row -> row.get("is_vip"), row -> row.get("is_standing"),
                        row -> row.get("surcharge"), row -> row.get("seats"))
                .containsExactly(
                        tuple("A1", false, false, null, 2L),
                        tuple("vip2", true, true, null, 1L),
                        tuple("L1", true, false, null, 1L));
        assertThat(jdbc.queryForObject(
                "SELECT s.id FROM match_seats ms JOIN seats s ON s.id = ms.seat_id", Long.class)).isEqualTo(3L);
    }

    @Test
    void v2RefusesOneBlockCodeInTwoSectors() {
        assertRefused("twins", "v2_refused_same_block_code_in_two_sectors_of_a_stadium",
                "(1, 1, 'A1', 1, 1, FALSE), (2, 2, 'a1', 1, 1, FALSE)");
    }

    @Test
    void v2RefusesABlockWithSeatedAndStandingPlaces() {
        assertRefused("mixed", "v2_refused_block_mixes_seated_and_standing_places",
                "(1, 1, 'A1', 1, 1, FALSE), (2, 1, 'A1', 1, 2, TRUE)");
    }

    private static void assertRefused(String database, String constraint, String seats) {
        JdbcTemplate jdbc = v1Database(database);
        jdbc.execute("INSERT INTO clubs (name, city, created_at) VALUES ('C', 'Sofia', CURRENT_TIMESTAMP)");
        jdbc.execute("INSERT INTO stadiums (club_id, name, city, capacity, layout_json, created_at) "
                + "VALUES (1, 'S', 'Sofia', 2, '{}', CURRENT_TIMESTAMP)");
        jdbc.execute("INSERT INTO sectors (stadium_id, code, name, base_price) VALUES (1, 'A', 'A', 10), (1, 'B', 'B', 10)");
        jdbc.execute("INSERT INTO seats (id, sector_id, block_code, row_num, seat_num, is_standing) VALUES " + seats);
        List<Map<String, Object>> before = jdbc.queryForList("SELECT * FROM seats ORDER BY id");

        assertThatThrownBy(() -> upgrade(jdbc)).hasStackTraceContaining(constraint);

        assertThat(jdbc.queryForList("SELECT * FROM seats ORDER BY id")).isEqualTo(before);
        assertThat(jdbc.queryForList("SELECT * FROM clubs").get(0)).doesNotContainKey("slug");
    }

    private static JdbcTemplate v1Database(String name) {
        DataSource dataSource = new DriverManagerDataSource(
                "jdbc:h2:mem:" + name + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1", "sa", "");
        Flyway.configure().dataSource(dataSource).target("1").load().migrate();
        return new JdbcTemplate(dataSource);
    }

    private static void upgrade(JdbcTemplate jdbc) {
        Flyway.configure().dataSource(jdbc.getDataSource()).load().migrate();
    }
}
