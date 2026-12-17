package com.bakery.ordersservice.dto.response;

public record LeftoverResponse(
        Long id,
        Long workdayId,
        Long productId,
        String productName,
        Integer quantity,
        String note) {
}
