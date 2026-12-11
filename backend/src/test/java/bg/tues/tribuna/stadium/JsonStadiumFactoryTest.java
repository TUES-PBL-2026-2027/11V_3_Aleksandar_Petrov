package bg.tues.tribuna.stadium;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.DomainException;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JsonStadiumFactoryTest {

    private JsonStadiumFactory factory;
    private Club club;

    @BeforeEach
    void setUp() {
        factory = new JsonStadiumFactory();
        club = new Club("CSKA Sofia", "Sofia", "https://example.com/cska.png");
    }

    @Test
    void buildCreatesStadiumSectorsAndSeatsWithSummedCapacity() {
        StadiumUploadRequest request = new StadiumUploadRequest(
                1L,
                "Balgarska Armia",
                "Sofia",
                List.of(
                        new SectorSpec("A", "Sector A", new BigDecimal("25"), List.of(
                                new BlockSpec("A1", 2, 5, false),
                                new BlockSpec("VIP1", 1, 4, false)
                        )),
                        new SectorSpec("G", "Sector G", new BigDecimal("10"), List.of(
                                new BlockSpec("G1", 2, 3, true)
                        ))
                )
        );

        StadiumAggregate aggregate = factory.build(club, request, "{\"sectors\":[]}");

        assertThat(aggregate.stadium().getName()).isEqualTo("Balgarska Armia");
        assertThat(aggregate.stadium().getCapacity()).isEqualTo(20);
        assertThat(aggregate.sectors()).hasSize(2);
        assertThat(aggregate.seats()).hasSize(20);
        assertThat(aggregate.seats()).filteredOn(Seat::isStanding).hasSize(6);
        assertThat(aggregate.seats()).filteredOn(s -> !s.isStanding()).hasSize(14);
        assertThat(aggregate.sectors().get(0).getBasePrice()).isEqualByComparingTo("25.00");
    }

    @Test
    void buildRejectsDuplicateSectorCodeCaseInsensitive() {
        StadiumUploadRequest request = new StadiumUploadRequest(
                1L,
                "Balgarska Armia",
                "Sofia",
                List.of(
                        new SectorSpec("A", "Sector A", new BigDecimal("20.00"), List.of(
                                new BlockSpec("A1", 1, 2, false)
                        )),
                        new SectorSpec("a", "Duplicate A", new BigDecimal("30.00"), List.of(
                                new BlockSpec("A2", 1, 2, false)
                        ))
                )
        );

        assertThatThrownBy(() -> factory.build(club, request, "{}"))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("Duplicate sector code");
    }

    @Test
    void buildRejectsDuplicateBlockCodeWithinSector() {
        StadiumUploadRequest request = new StadiumUploadRequest(
                1L,
                "Balgarska Armia",
                "Sofia",
                List.of(
                        new SectorSpec("B", "Sector B", new BigDecimal("18.00"), List.of(
                                new BlockSpec("B1", 1, 2, false),
                                new BlockSpec("b1", 2, 2, false)
                        ))
                )
        );

        assertThatThrownBy(() -> factory.build(club, request, "{}"))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("Duplicate block code");
    }

    @Test
    void zeroRowsAreRejected() {
        assertThat(violatedFields(stadiumOf(new BlockSpec("C1", 0, 5, false)))).containsExactly("sectors[0].blocks[0].rows");
    }

    @Test
    void oversizedValuesAndNullElementsAreRejected() {
        BlockSpec huge = new BlockSpec("C".repeat(33), StadiumLimits.MAX_BLOCK_ROWS + 1,
                StadiumLimits.MAX_SEATS_PER_ROW + 1, false);
        StadiumUploadRequest request = new StadiumUploadRequest(1L, "N".repeat(161), "C".repeat(81), Arrays.asList(
                new SectorSpec("S".repeat(17), "N".repeat(101), new BigDecimal("10000.01"), Arrays.asList(huge, null)),
                new SectorSpec("B", "Sector B", new BigDecimal("1.001"), List.of(new BlockSpec("B1", 1, 1, false))),
                null
        ));

        assertThat(violatedFields(request)).containsExactlyInAnyOrder(
                "name", "city", "sectors[0].code", "sectors[0].name", "sectors[0].basePrice",
                "sectors[0].blocks[0].code", "sectors[0].blocks[0].rows", "sectors[0].blocks[0].seatsPerRow",
                "sectors[0].blocks[1].<list element>", "sectors[1].basePrice", "sectors[2].<list element>");
    }

    @Test
    void buildRejectsCapacityAboveTheLimit() {
        BlockSpec half = new BlockSpec("C1", 100, StadiumLimits.MAX_STADIUM_CAPACITY / 200, false);
        BlockSpec other = new BlockSpec("C2", 100, StadiumLimits.MAX_STADIUM_CAPACITY / 200, false);
        BlockSpec oneMore = new BlockSpec("C3", 1, 1, false);

        assertThatThrownBy(() -> factory.build(club, stadiumOf(half, other, oneMore), "{}"))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("capacity");
        // would wrap around to a small number in int arithmetic
        assertThatThrownBy(() -> factory.build(club, stadiumOf(new BlockSpec("C1", 65_536, 65_536, false)), "{}"))
                .isInstanceOf(DomainException.class)
                .hasMessageContaining("capacity");
    }

    private static StadiumUploadRequest stadiumOf(BlockSpec... blocks) {
        return new StadiumUploadRequest(1L, "Balgarska Armia", "Sofia",
                List.of(new SectorSpec("C", "Sector C", new BigDecimal("15.00"), List.of(blocks))));
    }

    private static List<String> violatedFields(StadiumUploadRequest request) {
        try (ValidatorFactory validation = Validation.buildDefaultValidatorFactory()) {
            return validation.getValidator().validate(request).stream()
                    .map(violation -> violation.getPropertyPath().toString())
                    .toList();
        }
    }

    @Test
    void buildPreservesStandingFlagOnStandingBlocks() {
        StadiumUploadRequest request = new StadiumUploadRequest(
                1L,
                "Balgarska Armia",
                "Sofia",
                List.of(
                        new SectorSpec("G", "North Stand", new BigDecimal("12.50"), List.of(
                                new BlockSpec("G1", 2, 2, true)
                        ))
                )
        );

        StadiumAggregate aggregate = factory.build(club, request, "{}");

        assertThat(aggregate.seats()).hasSize(4);
        assertThat(aggregate.seats()).allSatisfy(seat -> assertThat(seat.isStanding()).isTrue());
    }
}
