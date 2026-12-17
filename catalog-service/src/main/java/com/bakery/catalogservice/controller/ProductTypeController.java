package com.bakery.catalogservice.controller;

import com.bakery.catalogservice.dto.request.CreateProductTypeRequest;
import com.bakery.catalogservice.dto.request.UpdateProductTypeRequest;
import com.bakery.catalogservice.dto.response.ProductTypeResponse;
import com.bakery.catalogservice.service.ProductTypeService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/product-types")
public class ProductTypeController {

    private final ProductTypeService productTypeService;

    public ProductTypeController(ProductTypeService productTypeService) {
        this.productTypeService = productTypeService;
    }

    @GetMapping
    public List<ProductTypeResponse> findAll() {
        return productTypeService.findAll();
    }

    @GetMapping("/{id}")
    public ProductTypeResponse findById(@PathVariable Long id) {
        return productTypeService.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductTypeResponse create(@Valid @RequestBody CreateProductTypeRequest request) {
        return productTypeService.create(request);
    }

    @PutMapping("/{id}")
    public ProductTypeResponse update(
            @PathVariable Long id,
            @Valid @RequestBody UpdateProductTypeRequest request) {
        return productTypeService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        productTypeService.delete(id);
    }
}
