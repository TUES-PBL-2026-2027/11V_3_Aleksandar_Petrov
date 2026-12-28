package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.DomainException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JsonStadiumFactoryTest {

    private JsonStadiumFactory factory;
    private Club club;

    @BeforeEach
    void setUp() {
        factory = new JsonStadiumFactory();
        club = new Club("cska", "CSKA Sofia", "Sofia", 1, "https://example.com/cska.png");
    }

    @Test
    void buildCreatesStadiumSectorsBlocksAndSeatsWithSummedCapacity() {
        StadiumUploadRequest request = stadiumWith(
                sector("A", "25", block("A1", rows(2, 5)), block("VIP1", rows(1, 4))),
                sector("G", "10", new BlockSpec("G1", new BigDecimal("12.5"), false, true, rows(2, 3))));

        StadiumAggregate aggregate = factory.build(club, request, "{}");

        assertThat(aggregate.stadium().getName()).isEqualTo("Balgarska Armia");
        assertThat(aggregate.stadium().getSlug()).isEqualTo("armia");
        assertThat(aggregate.stadium().getCapacity()).isEqualTo(20);
        assertThat(aggregate.sectors()).hasSize(2);
        assertThat(aggregate.blocks()).extracting(Block::getCode).containsExactly("A1", "VIP1", "G1");
        assertThat(aggregate.blocks()).extracting(Block::getSurcharge)
                .containsExactly(null, null, new BigDecimal("2.50"));
        assertThat(aggregate.seats()).hasSize(20);
        assertThat(aggregate.seats()).filteredOn(seat -> seat.getBlock().isStanding()).hasSize(6);
        assertThat(aggregate.sectors().get(0).getBasePrice()).isEqualByComparingTo("25.00");
    }

    @Test
    void runsGiveUnevenRowsAndGaps() {
        StadiumAggregate aggregate = factory.build(club, stadiumOf(
                block("C1", List.of(new SeatRun(2, 12, 13), new SeatRun(1, 1, 3), new SeatRun(2, 1, 2)))), "{}");

        assertThat(aggregate.seats()).extracting(Seat::code).containsExactly(
                "C1-R1-N1", "C1-R1-N2", "C1-R1-N3", "C1-R2-N1", "C1-R2-N2", "C1-R2-N12", "C1-R2-N13");
    }

    @Test
    void badRunsAndBlocksAreRefused() {
        assertRefused(stadiumOf(block("C1", List.of(new SeatRun(1, 5, 9), new SeatRun(1, 1, 5)))), "overlap");
        assertRefused(stadiumOf(block("C1", List.of(new SeatRun(1, 2, 1)))), "ends before");
        assertRefused(stadiumOf(block("C1", List.of(
                new SeatRun(1, 1, 600), new SeatRun(1, 700, 1100)))), "A row holds at most");
        assertRefused(stadiumOf(block("C1", rows(1, 1)), block("C2", List.of())), "has no seats");
        assertRefused(stadiumOf(new BlockSpec("C1", new BigDecimal("14.99"), false, false, rows(1, 1))), "base price");
        assertRefused(stadiumWith(sector("A", "20", block("B1", rows(1, 2))), sector("a", "30", block("B2", rows(1, 2)))),
                "Duplicate sector code");
        assertRefused(stadiumWith(sector("A", "20", block("B1", rows(1, 2))), sector("B", "20", block("b1", rows(1, 2)))),
                "Duplicate block code");
    }

    @Test
    void aClosedSectorMayHaveBlocksWithoutSeats() {
        SectorSpec closed = new SectorSpec("Z", "Sector Z", BigDecimal.TEN, true, false, List.of(block("Z1", List.of())));

        StadiumAggregate aggregate = factory.build(
                club, stadiumWith(sector("A", "10", block("A1", rows(1, 2))), closed), "{}");

        assertThat(aggregate.blocks()).hasSize(2);
        assertThat(aggregate.seats()).hasSize(2);
        assertRefused(stadiumWith(closed), "at least one seat");
    }

    @Test
    void zeroRowsAreRejected() {
        assertThat(violatedFields(stadiumOf(block("C1", List.of(new SeatRun(0, 1, 5))))))
                .containsExactly("sectors[0].blocks[0].seats[0].row");
    }

    @Test
    void oversizedValuesAndNullElementsAreRejected() {
        BlockSpec huge = block("C".repeat(33), List.of(new SeatRun(
                StadiumLimits.MAX_BLOCK_ROWS + 1, 1, StadiumLimits.MAX_SEAT_NUMBER + 1)));
        StadiumUploadRequest request = new StadiumUploadRequest(1L, "a b", "N".repeat(161), "C".repeat(81), Arrays.asList(
                new SectorSpec("S".repeat(17), "N".repeat(101), new BigDecimal("10000.01"), false, false,
                        Arrays.asList(huge, null)),
                sector("B", "1.001", block("B1", rows(1, 1))),
                null
        ));

        assertThat(violatedFields(request)).containsExactlyInAnyOrder(
                "slug", "name", "city", "sectors[0].code", "sectors[0].name", "sectors[0].basePrice",
                "sectors[0].blocks[0].code", "sectors[0].blocks[0].seats[0].row", "sectors[0].blocks[0].seats[0].to",
                "sectors[0].blocks[1].<list element>", "sectors[1].basePrice", "sectors[2].<list element>");
    }

    @Test
    void buildRejectsCapacityAboveTheLimit() {
        int rowsPerHalf = StadiumLimits.MAX_STADIUM_CAPACITY / StadiumLimits.MAX_SEATS_PER_ROW / 2;
        BlockSpec half = block("C1", rows(rowsPerHalf, StadiumLimits.MAX_SEATS_PER_ROW));
        BlockSpec other = block("C2", rows(rowsPerHalf, StadiumLimits.MAX_SEATS_PER_ROW));

        assertRefused(stadiumOf(half, other, block("C3", rows(1, 1))), "capacity");
    }

    // every file the loader starts from must pass the same checks as an upload
    @Test
    void theStartingCatalogBuilds() throws IOException {
        ObjectMapper mapper = new ObjectMapper();
        List<Path> files;
        try (Stream<Path> found = Files.list(Path.of("src/main/resources/catalog/stadiums"))) {
            files = found.toList();
        }
        assertThat(files).isNotEmpty().allSatisfy(file -> {
            ObjectNode json = (ObjectNode) mapper.readTree(file.toFile());
            json.remove(List.of("club", "match"));
            json.put("clubId", 1);
            StadiumUploadRequest request = mapper.treeToValue(json, StadiumUploadRequest.class);
            assertThat(violatedFields(request)).isEmpty();
            assertThat(factory.build(club, request, "{}").seats()).isNotEmpty();
        });
    }

    private void assertRefused(StadiumUploadRequest request, String message) {
        assertThatThrownBy(() -> factory.build(club, request, "{}"))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining(message);
    }

    private static List<SeatRun> rows(int rows, int seatsPerRow) {
        return IntStream.rangeClosed(1, rows).mapToObj(row -> new SeatRun(row, 1, seatsPerRow)).toList();
    }

    private static BlockSpec block(String code, List<SeatRun> seats) {
        return new BlockSpec(code, null, false, false, seats);
    }

    private static SectorSpec sector(String code, String basePrice, BlockSpec... blocks) {
        return new SectorSpec(code, "Sector " + code, new BigDecimal(basePrice), false, false, List.of(blocks));
    }

    private static StadiumUploadRequest stadiumWith(SectorSpec... sectors) {
        return new StadiumUploadRequest(1L, "armia", "Balgarska Armia", "Sofia", List.of(sectors));
    }

    private static StadiumUploadRequest stadiumOf(BlockSpec... blocks) {
        return stadiumWith(sector("C", "15.00", blocks));
    }

    private static List<String> violatedFields(StadiumUploadRequest request) {
        try (ValidatorFactory validation = Validation.buildDefaultValidatorFactory()) {
            return validation.getValidator().validate(request).stream()
                    .map(violation -> violation.getPropertyPath().toString())
                    .toList();
        }
    }
}
