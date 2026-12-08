package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.common.Money;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.Sector;
import org.springframework.core.annotation.Order;
import java.math.BigDecimal;
import java.util.Locale;
import org.springframework.stereotype.Component;

@Component
@Order(1)
public class VipBlockPricingStrategy implements PricingStrategy {

    private static final String VIP_TOKEN = "VIP";

    @Override
    public boolean supports(Seat seat, Sector sector) {
        boolean vipBlock = seat != null
                && seat.getBlockCode() != null
                && seat.getBlockCode().toUpperCase(Locale.ROOT).contains(VIP_TOKEN);
        boolean vipSector = sector != null
                && sector.getCode() != null
                && sector.getCode().equalsIgnoreCase(VIP_TOKEN);
        return vipBlock || vipSector;
    }

    @Override
    public BigDecimal calculatePrice(BigDecimal zonePrice, Seat seat, Sector sector) {
        return Money.round(zonePrice.multiply(PricingConstants.VIP_PRICE_MULTIPLIER));
    }
}
