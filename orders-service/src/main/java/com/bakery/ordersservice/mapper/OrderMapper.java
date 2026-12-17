package com.bakery.ordersservice.mapper;

import com.bakery.ordersservice.dto.response.OrderItemResponse;
import com.bakery.ordersservice.dto.response.OrderResponse;
import com.bakery.ordersservice.dto.response.OrderSummaryResponse;
import com.bakery.ordersservice.entity.Order;
import com.bakery.ordersservice.entity.OrderItem;
import java.util.List;

public final class OrderMapper {

    private OrderMapper() {
    }

    public static OrderSummaryResponse toSummary(Order order) {
        return new OrderSummaryResponse(
                order.getId(),
                order.getWorkday().getId(),
                order.getCashierId(),
                order.getOrderType(),
                order.getTableNumber(),
                order.getCustomerLabel(),
                order.getState(),
                order.getDeliveryFee(),
                order.getTotal(),
                order.getCreatedAt(),
                order.getPaidAt(),
                order.getCancelledAt());
    }

    public static OrderResponse toResponse(Order order) {
        List<OrderItemResponse> items = order.getItems().stream()
                .map(OrderMapper::toItemResponse)
                .toList();
        return new OrderResponse(
                order.getId(),
                order.getWorkday().getId(),
                order.getCashierId(),
                order.getOrderType(),
                order.getTableNumber(),
                order.getCustomerLabel(),
                order.getState(),
                order.getDeliveryFee(),
                order.getTotal(),
                order.getCreatedAt(),
                order.getPaidAt(),
                order.getCancelledAt(),
                items);
    }

    private static OrderItemResponse toItemResponse(OrderItem item) {
        return new OrderItemResponse(
                item.getId(),
                item.getProductId(),
                item.getProductName(),
                item.getTypeName(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getSubtotal());
    }
}
