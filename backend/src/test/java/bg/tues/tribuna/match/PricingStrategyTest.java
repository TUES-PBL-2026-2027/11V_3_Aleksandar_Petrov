package bg.tues.tribuna.match;

import bg.tues.tribuna.club.Club;
import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.match.pricing.PricingStrategy;
import bg.tues.tribuna.match.pricing.PricingStrategyResolver;
import bg.tues.tribuna.match.pricing.StandardPricingStrategy;
import bg.tues.tribuna.match.pricing.VipBlockPricingStrategy;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.Sector;
import bg.tues.tribuna.stadium.Stadium;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.annotation.AnnotationAwareOrderComparator;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PricingStrategyTest {

    private StandardPricingStrategy standardStrategy;
    private VipBlockPricingStrategy vipStrategy;
    private PricingStrategyResolver resolver;
    private Sector regularSector;
    private Sector vipSector;
    private Seat regularSeat;
    private Seat vipBlockSeat;
    private Seat vipSectorSeat;

    @BeforeEach
    void setUp() {
        standardStrategy = new StandardPricingStrategy();
        vipStrategy = new VipBlockPricingStrategy();
        List<PricingStrategy> strategies = new ArrayList<>(List.of(standardStrategy, vipStrategy));
        AnnotationAwareOrderComparator.sort(strategies);
        resolver = new PricingStrategyResolver(strategies);

        Club club = new Club("CSKA Sofia", "Sofia", null);
        Stadium stadium = new Stadium(club, "Balgarska Armia", "Sofia", 100, "{}");
        regularSector = new Sector(stadium, "A", "Sector A", new BigDecimal("20.00"));
        vipSector = new Sector(stadium, "VIP", "VIP Lounge", new BigDecimal("50.00"));
        regularSeat = new Seat(regularSector, "A1", 1, 1, false);
        vipBlockSeat = new Seat(regularSector, "VIP2", 1, 1, false);
        vipSectorSeat = new Seat(vipSector, "L1", 1, 1, false);
    }

    @Test
    void standardStrategyReturnsScaledPrice() {
        BigDecimal price = standardStrategy.calculatePrice(new BigDecimal("20"), regularSeat, regularSector);
        assertThat(price).isEqualByComparingTo("20.00");
    }

    @Test
    void vipStrategyAppliesOnePointFiveMultiplier() {
        assertThat(vipStrategy.supports(vipBlockSeat, regularSector)).isTrue();
        assertThat(vipStrategy.supports(vipSectorSeat, vipSector)).isTrue();
        assertThat(vipStrategy.supports(regularSeat, regularSector)).isFalse();

        BigDecimal vipPrice = vipStrategy.calculatePrice(new BigDecimal("20.00"), vipBlockSeat, regularSector);
        assertThat(vipPrice).isEqualByComparingTo("30.00");
    }

    @Test
    void resolverSelectsVipOrStandardStrategy() {
        BigDecimal standardPrice = resolver.resolvePrice(new BigDecimal("20.00"), regularSeat, regularSector);
        BigDecimal vipPrice = resolver.resolvePrice(new BigDecimal("20.00"), vipBlockSeat, regularSector);

        assertThat(standardPrice).isEqualByComparingTo("20.00");
        assertThat(vipPrice).isEqualByComparingTo("30.00");
    }

    @Test
    void negativeOrMissingPriceIsRejectedFailFast() {
        assertThatThrownBy(() -> resolver.resolvePrice(new BigDecimal("-0.01"), regularSeat, regularSector))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> resolver.resolvePrice(null, vipBlockSeat, regularSector))
                .isInstanceOf(DomainException.class);
    }
}
