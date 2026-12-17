package com.bakery.userservice.client;

public record WorkdayLoginAccessResponse(
        boolean allowed,
        boolean canStart,
        String workdayState,
        String message) {
}
