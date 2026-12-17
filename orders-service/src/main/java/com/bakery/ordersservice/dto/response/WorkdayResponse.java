package com.bakery.ordersservice.dto.response;

import com.bakery.ordersservice.entity.WorkdayState;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record WorkdayResponse(
        Long id,
        LocalDate date,
        LocalDateTime openedAt,
        LocalDateTime closedAt,
        Long closedBy,
        WorkdayState state) {
}
