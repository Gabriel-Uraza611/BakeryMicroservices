package com.bakery.catalogservice.dto.response;

import java.math.BigDecimal;

public record ProductResponse(
        Long id,
        String name,
        BigDecimal price,
        boolean active,
        Long typeId,
        String typeName) {
}
