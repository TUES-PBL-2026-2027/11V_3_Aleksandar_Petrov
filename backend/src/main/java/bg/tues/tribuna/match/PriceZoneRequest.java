package bg.tues.tribuna.match;

import bg.tues.tribuna.common.Money;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record PriceZoneRequest(
        @NotNull Long sectorId,
        @NotNull @DecimalMin("0.00") @DecimalMax(Money.MAX_PRICE) @Digits(integer = 5, fraction = 2) BigDecimal price
) {
}
