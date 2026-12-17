package com.bakery.catalogservice.service;

import com.bakery.catalogservice.dto.request.CreateProductTypeRequest;
import com.bakery.catalogservice.dto.request.UpdateProductTypeRequest;
import com.bakery.catalogservice.dto.response.ProductTypeResponse;
import java.util.List;

public interface ProductTypeService {

    List<ProductTypeResponse> findAll();

    ProductTypeResponse findById(Long id);

    ProductTypeResponse create(CreateProductTypeRequest request);

    ProductTypeResponse update(Long id, UpdateProductTypeRequest request);

    void delete(Long id);
}
