package com.bakery.userservice.dto.response;

public record UserResponse(
        Long id,
        String name,
        String username,
        boolean active,
        Long roleId,
        String roleName) {
}
