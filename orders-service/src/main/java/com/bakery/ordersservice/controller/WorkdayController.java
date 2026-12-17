package com.bakery.ordersservice.controller;

import com.bakery.ordersservice.dto.request.CloseWorkdayRequest;
import com.bakery.ordersservice.dto.response.WorkdayAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayLoginAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayResponse;
import com.bakery.ordersservice.security.AuthenticatedUser;
import com.bakery.ordersservice.service.WorkdayService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/workdays")
public class WorkdayController {

    private final WorkdayService workdayService;

    public WorkdayController(WorkdayService workdayService) {
        this.workdayService = workdayService;
    }

    @GetMapping("/login-access")
    public WorkdayLoginAccessResponse loginAccess() {
        return workdayService.loginAccess();
    }

    @GetMapping("/access")
    public WorkdayAccessResponse access() {
        return workdayService.access();
    }

    @GetMapping("/current")
    public WorkdayResponse current() {
        return workdayService.current();
    }

    @PostMapping("/current/start")
    public WorkdayResponse start() {
        return workdayService.start();
    }

    @PostMapping("/current/close")
    public WorkdayResponse close(
            @Valid @RequestBody CloseWorkdayRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return workdayService.close(request, user);
    }
}
