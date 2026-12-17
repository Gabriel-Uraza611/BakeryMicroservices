package com.bakery.userservice.mapper;

import com.bakery.userservice.dto.response.RoleResponse;
import com.bakery.userservice.entity.Role;

public final class RoleMapper {

    private RoleMapper() {
    }

    public static RoleResponse toResponse(Role role) {
        return new RoleResponse(role.getId(), role.getName());
    }
}
