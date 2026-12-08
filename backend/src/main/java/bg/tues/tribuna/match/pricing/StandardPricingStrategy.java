package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.common.Money;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.Sector;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
@Order(Ordered.LOWEST_PRECEDENCE)
public class StandardPricingStrategy implements PricingStrategy {

    @Override
    public boolean supports(Seat seat, Sector sector) {
        return true;
    }

    @Override
    public BigDecimal calculatePrice(BigDecimal zonePrice, Seat seat, Sector sector) {
        return Money.round(zonePrice);
    }
}
