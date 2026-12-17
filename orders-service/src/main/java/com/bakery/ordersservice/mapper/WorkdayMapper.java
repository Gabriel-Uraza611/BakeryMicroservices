package com.bakery.ordersservice.mapper;

import com.bakery.ordersservice.dto.response.WorkdayResponse;
import com.bakery.ordersservice.entity.Workday;

public final class WorkdayMapper {

    private WorkdayMapper() {
    }

    public static WorkdayResponse toResponse(Workday workday) {
        return new WorkdayResponse(
                workday.getId(),
                workday.getDate(),
                workday.getOpenedAt(),
                workday.getClosedAt(),
                workday.getClosedBy(),
                workday.getState());
    }
}
