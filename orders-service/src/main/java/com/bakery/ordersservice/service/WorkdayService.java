package com.bakery.ordersservice.service;

import com.bakery.ordersservice.dto.request.CloseWorkdayRequest;
import com.bakery.ordersservice.dto.response.WorkdayAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayLoginAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayResponse;
import com.bakery.ordersservice.security.AuthenticatedUser;

public interface WorkdayService {

    WorkdayLoginAccessResponse loginAccess();

    WorkdayAccessResponse access();

    WorkdayResponse start();

    WorkdayResponse current();

    WorkdayResponse close(CloseWorkdayRequest request, AuthenticatedUser user);
}
