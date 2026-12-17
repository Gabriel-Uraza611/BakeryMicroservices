package com.bakery.ordersservice.mapper;

import com.bakery.ordersservice.dto.response.LeftoverResponse;
import com.bakery.ordersservice.entity.Leftover;

public final class LeftoverMapper {

    private LeftoverMapper() {
    }

    public static LeftoverResponse toResponse(Leftover leftover) {
        return new LeftoverResponse(
                leftover.getId(),
                leftover.getWorkday().getId(),
                leftover.getProductId(),
                leftover.getProductName(),
                leftover.getQuantity(),
                leftover.getNote());
    }
}
