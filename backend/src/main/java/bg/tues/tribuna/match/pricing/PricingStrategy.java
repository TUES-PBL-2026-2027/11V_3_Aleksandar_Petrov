package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.stadium.Block;

import java.math.BigDecimal;

public interface PricingStrategy {

    boolean supports(Block block);

    BigDecimal calculatePrice(BigDecimal zonePrice, Block block);
}
