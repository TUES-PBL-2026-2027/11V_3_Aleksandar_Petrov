package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.common.Money;
import bg.tues.tribuna.stadium.Block;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/** A block with its own price keeps its distance from the zone price. */
@Component
@Order(1)
public class SurchargePricingStrategy implements PricingStrategy {

    @Override
    public boolean supports(Block block) {
        return block.getSurcharge() != null;
    }

    @Override
    public BigDecimal calculatePrice(BigDecimal zonePrice, Block block) {
        return Money.round(zonePrice.add(block.getSurcharge()));
    }
}
