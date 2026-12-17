package com.bakery.catalogservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.bakery.catalogservice.dto.request.CreateProductTypeRequest;
import com.bakery.catalogservice.dto.request.UpdateProductTypeRequest;
import com.bakery.catalogservice.dto.response.ProductTypeResponse;
import com.bakery.catalogservice.entity.ProductType;
import com.bakery.catalogservice.exception.ConflictException;
import com.bakery.catalogservice.exception.ResourceNotFoundException;
import com.bakery.catalogservice.repository.ProductRepository;
import com.bakery.catalogservice.repository.ProductTypeRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProductTypeServiceImplTest {

    @Mock
    private ProductTypeRepository productTypeRepository;

    @Mock
    private ProductRepository productRepository;

    private ProductTypeServiceImpl productTypeService;

    @BeforeEach
    void setUp() {
        productTypeService = new ProductTypeServiceImpl(productTypeRepository, productRepository);
    }

    @Test
    void findAllMapsTypes() {
        ProductType type = new ProductType("parva");
        type.setId(1L);
        when(productTypeRepository.findAll()).thenReturn(List.of(type));

        List<ProductTypeResponse> result = productTypeService.findAll();

        assertEquals(1, result.size());
        assertEquals(1L, result.get(0).id());
        assertEquals("parva", result.get(0).name());
    }

    @Test
    void findByIdRejectsMissingType() {
        when(productTypeRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productTypeService.findById(99L));
    }

    @Test
    void createRejectsDuplicateName() {
        when(productTypeRepository.existsByName("parva")).thenReturn(true);

        assertThrows(ConflictException.class,
                () -> productTypeService.create(new CreateProductTypeRequest("parva")));
        verify(productTypeRepository, never()).save(any());
    }

    @Test
    void createSavesNewType() {
        when(productTypeRepository.existsByName("bebidas")).thenReturn(false);
        when(productTypeRepository.save(any(ProductType.class))).thenAnswer(invocation -> {
            ProductType type = invocation.getArgument(0);
            type.setId(7L);
            return type;
        });

        ProductTypeResponse result = productTypeService.create(new CreateProductTypeRequest("bebidas"));

        assertEquals(7L, result.id());
        assertEquals("bebidas", result.name());
    }

    @Test
    void updateRejectsDuplicateName() {
        ProductType type = new ProductType("parva");
        type.setId(1L);
        when(productTypeRepository.findById(1L)).thenReturn(Optional.of(type));
        when(productTypeRepository.existsByNameAndIdNot("bebidas", 1L)).thenReturn(true);

        assertThrows(ConflictException.class,
                () -> productTypeService.update(1L, new UpdateProductTypeRequest("bebidas")));
        verify(productTypeRepository, never()).save(any());
    }

    @Test
    void deleteRejectsTypeWithProducts() {
        ProductType type = new ProductType("parva");
        type.setId(1L);
        when(productTypeRepository.findById(1L)).thenReturn(Optional.of(type));
        when(productRepository.existsByTypeId(1L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> productTypeService.delete(1L));
        verify(productTypeRepository, never()).delete(any());
    }

    @Test
    void deleteRemovesTypeWithoutProducts() {
        ProductType type = new ProductType("parva");
        type.setId(1L);
        when(productTypeRepository.findById(1L)).thenReturn(Optional.of(type));
        when(productRepository.existsByTypeId(1L)).thenReturn(false);

        productTypeService.delete(1L);

        verify(productTypeRepository).delete(type);
    }
}
