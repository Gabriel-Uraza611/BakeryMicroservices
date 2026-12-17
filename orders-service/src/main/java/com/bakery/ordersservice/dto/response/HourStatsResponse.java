package com.bakery.ordersservice.dto.response;

import java.math.BigDecimal;

public record HourStatsResponse(
        int hour,
        int ordersCount,
        BigDecimal sales) {
}
