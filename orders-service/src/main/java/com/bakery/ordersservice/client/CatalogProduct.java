package com.bakery.ordersservice.client;

import java.math.BigDecimal;

public record CatalogProduct(
        Long id,
        String name,
        BigDecimal price,
        Long typeId,
        String typeName) {
}
