package com.bakery.catalogservice.service.impl;

import com.bakery.catalogservice.dto.request.CreateProductTypeRequest;
import com.bakery.catalogservice.dto.request.UpdateProductTypeRequest;
import com.bakery.catalogservice.dto.response.ProductTypeResponse;
import com.bakery.catalogservice.entity.ProductType;
import com.bakery.catalogservice.exception.ConflictException;
import com.bakery.catalogservice.exception.ResourceNotFoundException;
import com.bakery.catalogservice.mapper.ProductTypeMapper;
import com.bakery.catalogservice.repository.ProductRepository;
import com.bakery.catalogservice.repository.ProductTypeRepository;
import com.bakery.catalogservice.service.ProductTypeService;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ProductTypeServiceImpl implements ProductTypeService {

    private final ProductTypeRepository productTypeRepository;
    private final ProductRepository productRepository;

    public ProductTypeServiceImpl(
            ProductTypeRepository productTypeRepository,
            ProductRepository productRepository) {
        this.productTypeRepository = productTypeRepository;
        this.productRepository = productRepository;
    }

    @Override
    public List<ProductTypeResponse> findAll() {
        return productTypeRepository.findAll().stream()
                .map(ProductTypeMapper::toResponse)
                .toList();
    }

    @Override
    public ProductTypeResponse findById(Long id) {
        return ProductTypeMapper.toResponse(findType(id));
    }

    @Override
    @Transactional
    public ProductTypeResponse create(CreateProductTypeRequest request) {
        if (productTypeRepository.existsByName(request.name())) {
            throw new ConflictException("Product type already exists: " + request.name());
        }
        ProductType productType = new ProductType(request.name());
        return ProductTypeMapper.toResponse(productTypeRepository.save(productType));
    }

    @Override
    @Transactional
    public ProductTypeResponse update(Long id, UpdateProductTypeRequest request) {
        ProductType productType = findType(id);
        if (productTypeRepository.existsByNameAndIdNot(request.name(), id)) {
            throw new ConflictException("Product type already exists: " + request.name());
        }
        productType.setName(request.name());
        return ProductTypeMapper.toResponse(productTypeRepository.save(productType));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        ProductType productType = findType(id);
        if (productRepository.existsByTypeId(id)) {
            throw new ConflictException("Product type has associated products: " + id);
        }
        productTypeRepository.delete(productType);
    }

    private ProductType findType(Long id) {
        return productTypeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product type not found with id " + id));
    }
}
