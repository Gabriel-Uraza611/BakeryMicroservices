package com.bakery.ordersservice.repository;

import com.bakery.ordersservice.entity.Leftover;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LeftoverRepository extends JpaRepository<Leftover, Long> {

    List<Leftover> findByWorkdayIdOrderByIdAsc(Long workdayId);

    Optional<Leftover> findByWorkdayIdAndProductId(Long workdayId, Long productId);

    boolean existsByWorkdayIdAndProductId(Long workdayId, Long productId);
}
