package com.bakery.userservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateUserRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 50) String username,
        @NotNull Boolean active,
        @NotBlank @Size(max = 50) String role) {
}
