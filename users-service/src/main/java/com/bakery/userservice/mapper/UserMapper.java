package com.bakery.userservice.mapper;

import com.bakery.userservice.dto.response.UserResponse;
import com.bakery.userservice.entity.User;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getUsername(),
                user.isActive(),
                user.getRole().getId(),
                user.getRole().getName());
    }
}
