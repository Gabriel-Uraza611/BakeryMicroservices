package com.bakery.ordersservice.controller;

import com.bakery.ordersservice.dto.response.DailyStatsResponse;
import com.bakery.ordersservice.dto.response.StatsSummaryResponse;
import com.bakery.ordersservice.service.StatsService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stats")
public class StatsController {

    private final StatsService statsService;

    public StatsController(StatsService statsService) {
        this.statsService = statsService;
    }

    @GetMapping("/summary")
    public StatsSummaryResponse summary(@RequestParam(required = false) Long workdayId) {
        return statsService.summary(workdayId);
    }

    @GetMapping("/workdays")
    public List<DailyStatsResponse> workdays(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return statsService.workdays(from, to);
    }
}
