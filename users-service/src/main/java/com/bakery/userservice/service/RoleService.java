package com.bakery.userservice.service;

import com.bakery.userservice.dto.response.RoleResponse;
import java.util.List;

public interface RoleService {

    List<RoleResponse> findAll();

    RoleResponse findById(Long id);
}
