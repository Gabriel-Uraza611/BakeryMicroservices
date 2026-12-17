package com.bakery.catalogservice.repository;

import com.bakery.catalogservice.entity.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Override
    @EntityGraph(attributePaths = "type")
    Optional<Product> findById(Long id);

    @EntityGraph(attributePaths = "type")
    Optional<Product> findByName(String name);

    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, Long id);

    boolean existsByTypeId(Long typeId);

    @EntityGraph(attributePaths = "type")
    @Query("""
            SELECT p FROM Product p
            WHERE (:typeId IS NULL OR p.type.id = :typeId)
              AND (:search = '' OR LOWER(p.name) LIKE LOWER(CONCAT('%', CONCAT(:search, '%'))))
            ORDER BY p.name ASC
            """)
    List<Product> search(
            @Param("typeId") Long typeId,
            @Param("search") String search);
}
