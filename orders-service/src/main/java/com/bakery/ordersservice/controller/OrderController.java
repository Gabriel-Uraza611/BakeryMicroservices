package com.bakery.ordersservice.controller;

import com.bakery.ordersservice.dto.request.AddOrderItemRequest;
import com.bakery.ordersservice.dto.request.CreateOrderRequest;
import com.bakery.ordersservice.dto.request.UpdateOrderItemRequest;
import com.bakery.ordersservice.dto.response.OrderResponse;
import com.bakery.ordersservice.dto.response.OrderSummaryResponse;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.security.AuthenticatedUser;
import com.bakery.ordersservice.service.OrderService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public List<OrderSummaryResponse> findAll(
            @RequestParam(required = false) Long workdayId,
            @RequestParam(required = false) OrderState state,
            @RequestParam(required = false) String sort,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return orderService.findAll(workdayId, state, sort, user);
    }

    @GetMapping("/{id}")
    public OrderResponse findById(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return orderService.findById(id, user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(
            @Valid @RequestBody CreateOrderRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return orderService.create(request, user);
    }

    @PostMapping("/{id}/items")
    public OrderResponse addItem(
            @PathVariable Long id,
            @Valid @RequestBody AddOrderItemRequest request,
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
        return orderService.addItem(id, request, user, authorization);
    }

    @RequestMapping(
            path = "/{orderId}/items/{itemId}",
            method = {RequestMethod.PUT, RequestMethod.PATCH})
    public OrderResponse updateItem(
            @PathVariable Long orderId,
            @PathVariable Long itemId,
            @Valid @RequestBody UpdateOrderItemRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return orderService.updateItem(orderId, itemId, request, user);
    }

    @DeleteMapping("/{orderId}/items/{itemId}")
    public OrderResponse deleteItem(
            @PathVariable Long orderId,
            @PathVariable Long itemId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return orderService.deleteItem(orderId, itemId, user);
    }

    @PatchMapping("/{id}/pay")
    public OrderResponse pay(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return orderService.pay(id, user);
    }

    @PatchMapping("/{id}/cancel")
    public OrderResponse cancel(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return orderService.cancel(id, user);
    }
}
