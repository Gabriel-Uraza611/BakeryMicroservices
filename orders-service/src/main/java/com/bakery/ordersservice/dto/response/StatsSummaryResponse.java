package com.bakery.ordersservice.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record StatsSummaryResponse(
        Long workdayId,
        LocalDate date,
        int totalOrdersPaid,
        int totalProductsSold,
        BigDecimal totalSales,
        BigDecimal averageTicket,
        ProductStatsResponse mostSoldProduct,
        ProductStatsResponse leastSoldProduct,
        List<ProductStatsResponse> products,
        List<HourStatsResponse> ordersByHour) {
}
