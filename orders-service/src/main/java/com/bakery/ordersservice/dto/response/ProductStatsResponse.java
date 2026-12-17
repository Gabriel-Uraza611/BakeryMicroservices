package com.bakery.ordersservice.dto.response;

import java.math.BigDecimal;

public record ProductStatsResponse(
        Long productId,
        String productName,
        String typeName,
        int unitsSold,
        int ordersCount,
        BigDecimal revenue) {
}
