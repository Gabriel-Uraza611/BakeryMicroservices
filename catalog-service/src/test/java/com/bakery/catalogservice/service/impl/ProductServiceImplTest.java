package com.bakery.catalogservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.bakery.catalogservice.dto.request.CreateProductRequest;
import com.bakery.catalogservice.dto.request.UpdateProductRequest;
import com.bakery.catalogservice.dto.response.ProductResponse;
import com.bakery.catalogservice.entity.Product;
import com.bakery.catalogservice.entity.ProductType;
import com.bakery.catalogservice.exception.ConflictException;
import com.bakery.catalogservice.exception.PriceChangeNotAllowedException;
import com.bakery.catalogservice.exception.ResourceNotFoundException;
import com.bakery.catalogservice.repository.ProductRepository;
import com.bakery.catalogservice.repository.ProductTypeRepository;
import com.bakery.catalogservice.service.PriceChangePolicy;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProductServiceImplTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ProductTypeRepository productTypeRepository;

    @Mock
    private PriceChangePolicy priceChangePolicy;

    private ProductServiceImpl productService;

    @BeforeEach
    void setUp() {
        productService = new ProductServiceImpl(
                productRepository, productTypeRepository, priceChangePolicy);
    }

    @Test
    void findAllNormalizesSearchAndMapsProducts() {
        ProductType type = new ProductType("pan");
        type.setId(6L);
        Product product = new Product("baguette", new BigDecimal("5000.00"), type);
        product.setId(1L);
        when(productRepository.search(6L, "bag"))
                .thenReturn(List.of(product));

        List<ProductResponse> result = productService.findAll(6L, "  bag  ");

        assertEquals(1, result.size());
        assertEquals(1L, result.get(0).id());
        assertEquals("baguette", result.get(0).name());
        assertEquals(new BigDecimal("5000.00"), result.get(0).price());
        assertEquals(6L, result.get(0).typeId());
        assertEquals("pan", result.get(0).typeName());
    }

    @Test
    void findAllUsesEmptySearchWhenSearchIsNullOrBlank() {
        when(productRepository.search(null, "")).thenReturn(List.of());

        List<ProductResponse> result = productService.findAll(null, null);

        assertEquals(0, result.size());
        verify(productRepository).search(null, "");
    }

    @Test
    void findByIdRejectsMissingProduct() {
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productService.findById(99L));
    }

    @Test
    void createRejectsDuplicateName() {
        when(productRepository.existsByName("baguette")).thenReturn(true);

        assertThrows(ConflictException.class, () -> productService.create(
                new CreateProductRequest("baguette", new BigDecimal("5000.00"), 6L)));
        verify(productRepository, never()).save(any());
    }

    @Test
    void createRejectsMissingType() {
        when(productRepository.existsByName("baguette")).thenReturn(false);
        when(productTypeRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productService.create(
                new CreateProductRequest("baguette", new BigDecimal("5000.00"), 99L)));
    }

    @Test
    void createSavesNewProduct() {
        ProductType type = new ProductType("pan");
        type.setId(6L);
        when(productRepository.existsByName("baguette")).thenReturn(false);
        when(productTypeRepository.findById(6L)).thenReturn(Optional.of(type));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
            Product product = invocation.getArgument(0);
            product.setId(15L);
            return product;
        });

        ProductResponse result = productService.create(
                new CreateProductRequest("baguette", new BigDecimal("5000.00"), 6L));

        assertEquals(15L, result.id());
        assertEquals("baguette", result.name());
        assertEquals(new BigDecimal("5000.00"), result.price());
        assertEquals(6L, result.typeId());
        assertEquals("pan", result.typeName());
    }

    @Test
    void updateRejectsDuplicateName() {
        ProductType type = new ProductType("pan");
        type.setId(6L);
        Product product = new Product("baguette", new BigDecimal("5000.00"), type);
        product.setId(1L);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(productRepository.existsByNameAndIdNot("campesino", 1L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> productService.update(1L,
                new UpdateProductRequest("campesino", new BigDecimal("5200.00"), 6L)));
        verify(productRepository, never()).save(any());
    }

    @Test
    void updateChangesProductFields() {
        ProductType oldType = new ProductType("parva");
        oldType.setId(1L);
        ProductType newType = new ProductType("pan");
        newType.setId(6L);
        Product product = new Product("baguette", new BigDecimal("5000.00"), oldType);
        product.setId(1L);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(productRepository.existsByNameAndIdNot("baguette", 1L)).thenReturn(false);
        when(productTypeRepository.findById(6L)).thenReturn(Optional.of(newType));
        when(productRepository.save(product)).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse result = productService.update(1L,
                new UpdateProductRequest("baguette", new BigDecimal("5200.00"), 6L));

        verify(priceChangePolicy).validatePriceChange(
                new BigDecimal("5000.00"), new BigDecimal("5200.00"));
        assertEquals(new BigDecimal("5200.00"), result.price());
        assertEquals(6L, result.typeId());
        assertEquals("pan", result.typeName());
    }

    @Test
    void updateRejectsPriceChangeDuringWorkday() {
        ProductType type = new ProductType("pan");
        type.setId(6L);
        Product product = new Product("baguette", new BigDecimal("5000.00"), type);
        product.setId(1L);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));
        when(productRepository.existsByNameAndIdNot("baguette", 1L)).thenReturn(false);
        when(productTypeRepository.findById(6L)).thenReturn(Optional.of(type));
        doThrow(new PriceChangeNotAllowedException("Product prices can only be changed outside workday hours"))
                .when(priceChangePolicy)
                .validatePriceChange(new BigDecimal("5000.00"), new BigDecimal("5200.00"));

        assertThrows(PriceChangeNotAllowedException.class, () -> productService.update(1L,
                new UpdateProductRequest("baguette", new BigDecimal("5200.00"), 6L)));

        assertEquals(new BigDecimal("5000.00"), product.getPrice());
        verify(productRepository, never()).save(any());
    }

    @Test
    void deleteRemovesExistingProduct() {
        ProductType type = new ProductType("pan");
        type.setId(6L);
        Product product = new Product("baguette", new BigDecimal("5000.00"), type);
        product.setId(1L);
        when(productRepository.findById(1L)).thenReturn(Optional.of(product));

        productService.delete(1L);

        verify(productRepository).delete(product);
    }
}
