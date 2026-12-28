package bg.tues.tribuna.match;

import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.match.pricing.PricingStrategy;
import bg.tues.tribuna.match.pricing.PricingStrategyResolver;
import bg.tues.tribuna.match.pricing.StandardPricingStrategy;
import bg.tues.tribuna.match.pricing.SurchargePricingStrategy;
import bg.tues.tribuna.match.pricing.VipBlockPricingStrategy;
import bg.tues.tribuna.stadium.Block;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.annotation.AnnotationAwareOrderComparator;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PricingStrategyTest {

    private static final BigDecimal ZONE = new BigDecimal("20");

    private PricingStrategyResolver resolver;

    @BeforeEach
    void setUp() {
        List<PricingStrategy> strategies = new ArrayList<>(List.of(
                new StandardPricingStrategy(), new VipBlockPricingStrategy(), new SurchargePricingStrategy()));
        AnnotationAwareOrderComparator.sort(strategies);
        resolver = new PricingStrategyResolver(strategies);
    }

    @Test
    void anOwnPriceKeepsItsSurchargeEvenForAVipBlock() {
        assertThat(resolver.resolvePrice(ZONE, block("7.50", true))).isEqualByComparingTo("27.50");
        assertThat(resolver.resolvePrice(ZONE, block("0.00", true))).isEqualByComparingTo("20.00");
    }

    @Test
    void aVipBlockWithoutAPriceCostsOnePointFiveTimesTheZone() {
        assertThat(resolver.resolvePrice(ZONE, block(null, true))).isEqualByComparingTo("30.00");
    }

    @Test
    void everyOtherBlockCostsTheZonePrice() {
        assertThat(resolver.resolvePrice(ZONE, block(null, false))).isEqualByComparingTo("20.00");
    }

    @Test
    void negativeOrMissingPriceIsRejectedFailFast() {
        assertThatThrownBy(() -> resolver.resolvePrice(new BigDecimal("-0.01"), block(null, false)))
                .isInstanceOf(DomainException.class);
        assertThatThrownBy(() -> resolver.resolvePrice(null, block(null, true)))
                .isInstanceOf(DomainException.class);
    }

    private static Block block(String surcharge, boolean vip) {
        return new Block(null, "A1", surcharge == null ? null : new BigDecimal(surcharge), vip, false);
    }
}
