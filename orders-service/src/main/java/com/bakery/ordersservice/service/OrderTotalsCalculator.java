package com.bakery.ordersservice.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Objects;
import com.bakery.ordersservice.entity.OrderItem;
import org.springframework.stereotype.Component;

@Component
public class OrderTotalsCalculator {

    public BigDecimal itemSubtotal(int quantity, BigDecimal unitPrice) {
        return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
    }

    public BigDecimal orderTotal(List<OrderItem> items, BigDecimal deliveryFee) {
        BigDecimal itemsTotal = items.stream()
                .map(OrderItem::getSubtotal)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal fee = deliveryFee == null ? BigDecimal.ZERO : deliveryFee;
        return itemsTotal.add(fee).setScale(2, RoundingMode.HALF_UP);
    }
}
