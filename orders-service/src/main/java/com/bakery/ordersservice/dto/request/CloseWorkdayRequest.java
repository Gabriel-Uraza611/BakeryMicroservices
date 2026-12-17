package com.bakery.ordersservice.dto.request;

import jakarta.validation.constraints.NotBlank;

public record CloseWorkdayRequest(
        @NotBlank(message = "Confirmation phrase is required") String confirmation) {
}
