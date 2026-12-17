package com.bakery.catalogservice.repository;

import com.bakery.catalogservice.entity.Product;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @EntityGraph(attributePaths = "type")
    Optional<Product> findByName(String name);

    boolean existsByName(String name);

    boolean existsByTypeId(Long typeId);
}
