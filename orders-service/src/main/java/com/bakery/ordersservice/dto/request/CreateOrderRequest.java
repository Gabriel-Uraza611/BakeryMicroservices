package com.bakery.ordersservice.dto.request;

import com.bakery.ordersservice.entity.OrderType;
import jakarta.validation.constraints.NotNull;

public record CreateOrderRequest(
        @NotNull(message = "Order type is required") OrderType orderType,
        Integer tableNumber) {
}
