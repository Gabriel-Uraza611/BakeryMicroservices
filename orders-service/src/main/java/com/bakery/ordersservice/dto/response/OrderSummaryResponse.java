package com.bakery.ordersservice.dto.response;

import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.entity.OrderType;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record OrderSummaryResponse(
        Long id,
        Long workdayId,
        Long cashierId,
        OrderType orderType,
        Integer tableNumber,
        String customerLabel,
        OrderState state,
        BigDecimal deliveryFee,
        BigDecimal total,
        LocalDateTime createdAt,
        LocalDateTime paidAt,
        LocalDateTime cancelledAt) {
}
