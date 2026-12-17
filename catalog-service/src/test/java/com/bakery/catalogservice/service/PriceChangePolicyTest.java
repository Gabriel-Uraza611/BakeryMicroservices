package com.bakery.catalogservice.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.bakery.catalogservice.exception.PriceChangeNotAllowedException;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class PriceChangePolicyTest {

    private static final ZoneId ZONE = ZoneId.of("America/Bogota");

    private PriceChangePolicy policyAt(int hour, int minute) {
        Clock fixedClock = Clock.fixed(
                LocalDateTime.of(2026, 12, 17, hour, minute).atZone(ZONE).toInstant(),
                ZONE);
        return new PriceChangePolicy(fixedClock, "06:00", "20:00");
    }

    @Test
    void allowsPriceChangeBeforeWorkdayStarts() {
        PriceChangePolicy policy = policyAt(5, 59);

        assertDoesNotThrow(() -> policy.validatePriceChange(
                new BigDecimal("5000.00"), new BigDecimal("5200.00")));
    }

    @Test
    void rejectsPriceChangeAtWorkdayStart() {
        PriceChangePolicy policy = policyAt(6, 0);

        assertThrows(PriceChangeNotAllowedException.class, () -> policy.validatePriceChange(
                new BigDecimal("5000.00"), new BigDecimal("5200.00")));
    }

    @Test
    void rejectsPriceChangeDuringWorkday() {
        PriceChangePolicy policy = policyAt(10, 30);

        assertThrows(PriceChangeNotAllowedException.class, () -> policy.validatePriceChange(
                new BigDecimal("5000.00"), new BigDecimal("5200.00")));
    }

    @Test
    void allowsPriceChangeAtWorkdayEnd() {
        PriceChangePolicy policy = policyAt(20, 0);

        assertDoesNotThrow(() -> policy.validatePriceChange(
                new BigDecimal("5000.00"), new BigDecimal("5200.00")));
    }

    @Test
    void allowsUpdatesWithoutPriceChangeDuringWorkday() {
        PriceChangePolicy policy = policyAt(12, 0);

        assertDoesNotThrow(() -> policy.validatePriceChange(
                new BigDecimal("5000.00"), new BigDecimal("5000.000")));
    }
}
