package com.bakery.ordersservice.dto.response;

public record WorkdayLoginAccessResponse(
        boolean allowed,
        boolean canStart,
        String workdayState,
        String message) {
}
