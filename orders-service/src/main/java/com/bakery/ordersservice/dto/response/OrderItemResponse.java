package com.bakery.ordersservice.dto.response;

import java.math.BigDecimal;

public record OrderItemResponse(
        Long id,
        Long productId,
        String productName,
        String typeName,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal subtotal) {
}
