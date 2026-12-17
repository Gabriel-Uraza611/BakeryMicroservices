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
    private final LocalTime workdayStart;
    private final LocalTime workdayEnd;

    public PriceChangePolicy(
            Clock clock,
            @Value("${app.workday.start:06:00}") String workdayStart,
            @Value("${app.workday.end:20:00}") String workdayEnd) {
        this.clock = clock;
        this.workdayStart = LocalTime.parse(workdayStart);
        this.workdayEnd = LocalTime.parse(workdayEnd);
    }

    public void validatePriceChange(BigDecimal currentPrice, BigDecimal newPrice) {
        if (currentPrice != null && newPrice != null && currentPrice.compareTo(newPrice) == 0) {
            return;
        }

        LocalTime now = LocalTime.now(clock);
        if (!now.isBefore(workdayStart) && now.isBefore(workdayEnd)) {
            throw new PriceChangeNotAllowedException(
                    "Product prices can only be changed outside workday hours ("
                            + workdayStart + "-" + workdayEnd + ")");
        }
    }
}
