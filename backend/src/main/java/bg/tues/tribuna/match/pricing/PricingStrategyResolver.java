package bg.tues.tribuna.match.pricing;

import bg.tues.tribuna.common.DomainException;
import bg.tues.tribuna.stadium.Seat;
import bg.tues.tribuna.stadium.Sector;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class PricingStrategyResolver {

    // injected by Spring in @Order
    private final List<PricingStrategy> strategies;

    public PricingStrategyResolver(List<PricingStrategy> strategies) {
        this.strategies = strategies;
    }

    public BigDecimal resolvePrice(BigDecimal zonePrice, Seat seat, Sector sector) {
        if (zonePrice == null || zonePrice.compareTo(BigDecimal.ZERO) < 0) {
            throw new DomainException("Zone price must be non-negative");
        }
        PricingStrategy selected = strategies.stream()
                .filter(strategy -> strategy.supports(seat, sector))
                .findFirst()
                .orElseThrow();
        return selected.calculatePrice(zonePrice, seat, sector);
    }
}
