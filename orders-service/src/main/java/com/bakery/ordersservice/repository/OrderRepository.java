package com.bakery.ordersservice.repository;

import com.bakery.ordersservice.entity.Order;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.entity.OrderType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<Order, Long> {

    List<Order> findByWorkdayIdOrderByCreatedAtAsc(Long workdayId);

    List<Order> findByWorkdayIdAndStateOrderByCreatedAtAsc(Long workdayId, OrderState state);

    boolean existsByWorkdayIdAndState(Long workdayId, OrderState state);

    boolean existsByWorkdayIdAndTableNumberAndOrderTypeAndState(
            Long workdayId, Integer tableNumber, OrderType orderType, OrderState state);

    @EntityGraph(attributePaths = "items")
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findWithItemsById(@Param("id") Long id);
}
