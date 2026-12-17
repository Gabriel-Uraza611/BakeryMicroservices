package com.bakery.catalogservice.service;

import com.bakery.catalogservice.client.WorkdayStatusClient;
import com.bakery.catalogservice.exception.PriceChangeNotAllowedException;
import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component
public class PriceChangePolicy {

    private final WorkdayStatusClient workdayStatusClient;

    public PriceChangePolicy(WorkdayStatusClient workdayStatusClient) {
        this.workdayStatusClient = workdayStatusClient;
    }

    public void validatePriceChange(BigDecimal currentPrice, BigDecimal newPrice) {
        if (currentPrice != null && newPrice != null && currentPrice.compareTo(newPrice) == 0) {
            return;
        }

        if (!"CLOSED".equals(workdayStatusClient.getCurrentStatus().workdayState())) {
            throw new PriceChangeNotAllowedException(
                    "Product prices can only be changed after the current workday is closed");
        }
    }
}
