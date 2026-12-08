package bg.tues.tribuna.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Money {

    public static final int SCALE = 2;
    // here and not in match.pricing: stadium uses it too, and match already depends on stadium
    public static final String MAX_PRICE = "10000.00";

    private Money() {
    }

    public static BigDecimal round(BigDecimal value) {
        return value.setScale(SCALE, RoundingMode.HALF_UP);
    }
}
