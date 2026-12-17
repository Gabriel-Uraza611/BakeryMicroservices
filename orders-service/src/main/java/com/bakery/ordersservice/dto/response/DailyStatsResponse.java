package com.bakery.ordersservice.dto.response;

import com.bakery.ordersservice.entity.WorkdayState;
import java.math.BigDecimal;
import java.time.LocalDate;

public record DailyStatsResponse(
        Long workdayId,
        LocalDate date,
        WorkdayState state,
        int totalOrdersPaid,
        int totalProductsSold,
        BigDecimal totalSales,
        BigDecimal averageTicket) {
}
