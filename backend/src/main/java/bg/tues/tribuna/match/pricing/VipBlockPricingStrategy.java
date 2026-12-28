package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.common.Money;
import bg.tues.tribuna.stadium.Block;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@Order(2)
public class VipBlockPricingStrategy implements PricingStrategy {

    @Override
    public boolean supports(Block block) {
        return block.isVip();
    }

    @Override
    public BigDecimal calculatePrice(BigDecimal zonePrice, Block block) {
        return Money.round(zonePrice.multiply(PricingConstants.VIP_PRICE_MULTIPLIER));
    }
}
