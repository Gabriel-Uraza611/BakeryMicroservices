package com.bakery.ordersservice.repository;

import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.entity.WorkdayState;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkdayRepository extends JpaRepository<Workday, Long> {

    Optional<Workday> findByDate(LocalDate date);

    boolean existsByDate(LocalDate date);

    Optional<Workday> findFirstByState(WorkdayState state);

    List<Workday> findAllByOrderByDateAsc();
}
