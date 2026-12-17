package com.bakery.ordersservice.service;

import com.bakery.ordersservice.dto.request.CreateLeftoverRequest;
import com.bakery.ordersservice.dto.request.UpdateLeftoverRequest;
import com.bakery.ordersservice.dto.response.LeftoverResponse;
import com.bakery.ordersservice.security.AuthenticatedUser;
import java.util.List;

public interface LeftoverService {

    List<LeftoverResponse> findAll(Long workdayId, AuthenticatedUser user);

    LeftoverResponse findById(Long id, AuthenticatedUser user);

    LeftoverResponse create(
            CreateLeftoverRequest request, AuthenticatedUser user, String authorizationHeader);

    LeftoverResponse update(Long id, UpdateLeftoverRequest request, AuthenticatedUser user);

    void delete(Long id, AuthenticatedUser user);
}
