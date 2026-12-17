package com.bakery.ordersservice.service;

import com.bakery.ordersservice.dto.response.DailyStatsResponse;
import com.bakery.ordersservice.dto.response.StatsSummaryResponse;
import java.time.LocalDate;
import java.util.List;

public interface StatsService {

    StatsSummaryResponse summary(Long workdayId);

    List<DailyStatsResponse> workdays(LocalDate from, LocalDate to);
}
