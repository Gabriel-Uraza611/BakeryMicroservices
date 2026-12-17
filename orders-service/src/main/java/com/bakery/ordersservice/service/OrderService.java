package com.bakery.ordersservice.service;

import com.bakery.ordersservice.dto.request.AddOrderItemRequest;
import com.bakery.ordersservice.dto.request.CreateOrderRequest;
import com.bakery.ordersservice.dto.request.UpdateOrderItemRequest;
import com.bakery.ordersservice.dto.response.OrderResponse;
import com.bakery.ordersservice.dto.response.OrderSummaryResponse;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.security.AuthenticatedUser;
import java.util.List;

public interface OrderService {

    OrderResponse create(CreateOrderRequest request, AuthenticatedUser user);

    List<OrderSummaryResponse> findAll(
            Long workdayId, OrderState state, String sort, AuthenticatedUser user);

    OrderResponse findById(Long id, AuthenticatedUser user);

    OrderResponse addItem(
            Long orderId,
            AddOrderItemRequest request,
            AuthenticatedUser user,
            String authorizationHeader);

    OrderResponse updateItem(
            Long orderId,
            Long itemId,
            UpdateOrderItemRequest request,
            AuthenticatedUser user);

    OrderResponse deleteItem(Long orderId, Long itemId, AuthenticatedUser user);

    OrderResponse pay(Long orderId, AuthenticatedUser user);

    OrderResponse cancel(Long orderId, AuthenticatedUser user);
}
