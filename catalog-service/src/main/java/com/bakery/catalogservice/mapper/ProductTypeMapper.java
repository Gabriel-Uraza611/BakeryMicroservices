package com.bakery.catalogservice.mapper;

import com.bakery.catalogservice.dto.response.ProductTypeResponse;
import com.bakery.catalogservice.entity.ProductType;

public final class ProductTypeMapper {

    private ProductTypeMapper() {
    }

    public static ProductTypeResponse toResponse(ProductType productType) {
        return new ProductTypeResponse(productType.getId(), productType.getName());
    }
}
