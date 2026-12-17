package com.bakery.catalogservice.service;

import com.bakery.catalogservice.exception.PriceChangeNotAllowedException;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalTime;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class PriceChangePolicy {

    private final Clock clock;
    private final LocalTime shiftStart;
    private final LocalTime shiftEnd;

    public PriceChangePolicy(
            Clock clock,
            @Value("${app.shift.start:06:00}") String shiftStart,
            @Value("${app.shift.end:20:00}") String shiftEnd) {
        this.clock = clock;
        this.shiftStart = LocalTime.parse(shiftStart);
        this.shiftEnd = LocalTime.parse(shiftEnd);
    }

    public void validatePriceChange(BigDecimal currentPrice, BigDecimal newPrice) {
        if (currentPrice != null && newPrice != null && currentPrice.compareTo(newPrice) == 0) {
            return;
        }

        LocalTime now = LocalTime.now(clock);
        if (!now.isBefore(shiftStart) && now.isBefore(shiftEnd)) {
            throw new PriceChangeNotAllowedException(
                    "Product prices can only be changed outside shift hours ("
                            + shiftStart + "-" + shiftEnd + ")");
        }
    }
}
