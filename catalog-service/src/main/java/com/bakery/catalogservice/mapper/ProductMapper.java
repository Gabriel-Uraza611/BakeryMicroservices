package com.bakery.catalogservice.mapper;

import com.bakery.catalogservice.dto.response.ProductResponse;
import com.bakery.catalogservice.entity.Product;

public final class ProductMapper {

    private ProductMapper() {
    }

    public static ProductResponse toResponse(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.getType().getId(),
                product.getType().getName());
    }
}
