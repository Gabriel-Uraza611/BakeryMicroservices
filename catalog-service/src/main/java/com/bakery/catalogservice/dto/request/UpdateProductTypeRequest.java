package com.bakery.catalogservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProductTypeRequest(
        @NotBlank @Size(max = 50) String name) {
}
