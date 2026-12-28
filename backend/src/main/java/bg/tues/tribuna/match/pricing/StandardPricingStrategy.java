package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.common.Money;
import bg.tues.tribuna.stadium.Block;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class StandardPricingStrategy implements PricingStrategy {

    @Override
    public boolean supports(Block block) {
        return true;
    }

    @Override
    public BigDecimal calculatePrice(BigDecimal zonePrice, Block block) {
        return Money.round(zonePrice);
    }
}
