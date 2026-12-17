package com.bakery.ordersservice.controller;

import com.bakery.ordersservice.dto.request.CreateLeftoverRequest;
import com.bakery.ordersservice.dto.request.UpdateLeftoverRequest;
import com.bakery.ordersservice.dto.response.LeftoverResponse;
import com.bakery.ordersservice.security.AuthenticatedUser;
import com.bakery.ordersservice.service.LeftoverService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/leftovers")
public class LeftoverController {

    private final LeftoverService leftoverService;

    public LeftoverController(LeftoverService leftoverService) {
        this.leftoverService = leftoverService;
    }

    @GetMapping
    public List<LeftoverResponse> findAll(
            @RequestParam(required = false) Long workdayId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return leftoverService.findAll(workdayId, user);
    }

    @GetMapping("/{id}")
    public LeftoverResponse findById(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return leftoverService.findById(id, user);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LeftoverResponse create(
            @Valid @RequestBody CreateLeftoverRequest request,
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
        return leftoverService.create(request, user, authorization);
    }

    @PutMapping("/{id}")
    public LeftoverResponse update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateLeftoverRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return leftoverService.update(id, request, user);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser user) {
        leftoverService.delete(id, user);
    }
}
