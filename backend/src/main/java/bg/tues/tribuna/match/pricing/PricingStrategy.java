package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.Sector;
import java.math.BigDecimal;

public interface PricingStrategy {

    boolean supports(Seat seat, Sector sector);

    BigDecimal calculatePrice(BigDecimal zonePrice, Seat seat, Sector sector);
}
