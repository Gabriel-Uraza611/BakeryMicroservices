package com.bakery.ordersservice.dto.response;

public record WorkdayAccessResponse(
        boolean canEnterCashier,
        boolean canStart,
        String workdayState,
        String message,
        String startTime,
        String closeTime) {
}
