package com.bakery.catalogservice.service.impl;

import com.bakery.catalogservice.dto.request.CreateProductRequest;
import com.bakery.catalogservice.dto.request.UpdateProductRequest;
import com.bakery.catalogservice.dto.response.ProductResponse;
import com.bakery.catalogservice.entity.Product;
import com.bakery.catalogservice.entity.ProductType;
import com.bakery.catalogservice.exception.ConflictException;
import com.bakery.catalogservice.exception.ResourceNotFoundException;
import com.bakery.catalogservice.mapper.ProductMapper;
import com.bakery.catalogservice.repository.ProductRepository;
import com.bakery.catalogservice.repository.ProductTypeRepository;
import com.bakery.catalogservice.service.PriceChangePolicy;
import com.bakery.catalogservice.service.ProductService;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final ProductTypeRepository productTypeRepository;
    private final PriceChangePolicy priceChangePolicy;

    public ProductServiceImpl(
            ProductRepository productRepository,
            ProductTypeRepository productTypeRepository,
            PriceChangePolicy priceChangePolicy) {
        this.productRepository = productRepository;
        this.productTypeRepository = productTypeRepository;
        this.priceChangePolicy = priceChangePolicy;
    }

    @Override
    public List<ProductResponse> findAll(Long typeId, String search) {
        String normalizedSearch = (search == null || search.isBlank()) ? "" : search.trim();
        return productRepository.search(typeId, normalizedSearch).stream()
                .map(ProductMapper::toResponse)
                .toList();
    }

    @Override
    public ProductResponse findById(Long id) {
        return ProductMapper.toResponse(findProduct(id));
    }

    @Override
    @Transactional
    public ProductResponse create(CreateProductRequest request) {
        if (productRepository.existsByName(request.name())) {
            throw new ConflictException("Product already exists: " + request.name());
        }
        ProductType type = findType(request.typeId());
        Product product = new Product(request.name(), request.price(), type);
        return ProductMapper.toResponse(productRepository.save(product));
    }

    @Override
    @Transactional
    public ProductResponse update(Long id, UpdateProductRequest request) {
        Product product = findProduct(id);
        if (productRepository.existsByNameAndIdNot(request.name(), id)) {
            throw new ConflictException("Product already exists: " + request.name());
        }
        ProductType type = findType(request.typeId());
        priceChangePolicy.validatePriceChange(product.getPrice(), request.price());
        product.setName(request.name());
        product.setPrice(request.price());
        product.setType(type);
        return ProductMapper.toResponse(productRepository.save(product));
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Product product = findProduct(id);
        productRepository.delete(product);
    }

    private Product findProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id " + id));
    }

    private ProductType findType(Long id) {
        return productTypeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product type not found with id " + id));
    }
}
