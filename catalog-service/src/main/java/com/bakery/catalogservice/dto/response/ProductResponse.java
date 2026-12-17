package com.bakery.catalogservice.dto.response;

import java.math.BigDecimal;

public record ProductResponse(
        Long id,
        String name,
        BigDecimal price,
        Long typeId,
        String typeName) {
}
