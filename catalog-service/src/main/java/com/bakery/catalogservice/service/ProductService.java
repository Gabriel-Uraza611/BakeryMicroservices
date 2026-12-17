package com.bakery.catalogservice.service;

import com.bakery.catalogservice.dto.request.CreateProductRequest;
import com.bakery.catalogservice.dto.request.UpdateProductRequest;
import com.bakery.catalogservice.dto.response.ProductResponse;
import java.util.List;

public interface ProductService {

    List<ProductResponse> findAll(Long typeId, String search);

    ProductResponse findById(Long id);

    ProductResponse create(CreateProductRequest request);

    ProductResponse update(Long id, UpdateProductRequest request);

    void delete(Long id);
}
