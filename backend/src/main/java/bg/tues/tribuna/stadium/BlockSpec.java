package bg.tues.tribuna.stadium;

import bg.tues.tribuna.common.Money;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record BlockSpec(
        @NotBlank @Size(max = 32) String code,
        @DecimalMin("0.00") @DecimalMax(Money.MAX_PRICE) @Digits(integer = 5, fraction = 2) BigDecimal price,
        boolean vip,
        boolean standing,
        @NotNull List<@NotNull @Valid SeatRun> seats
) {
}
