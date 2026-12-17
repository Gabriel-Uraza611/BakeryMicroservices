package com.bakery.ordersservice.service.impl;

import com.bakery.ordersservice.dto.response.DailyStatsResponse;
import com.bakery.ordersservice.dto.response.HourStatsResponse;
import com.bakery.ordersservice.dto.response.ProductStatsResponse;
import com.bakery.ordersservice.dto.response.StatsSummaryResponse;
import com.bakery.ordersservice.entity.Order;
import com.bakery.ordersservice.entity.OrderItem;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.exception.BadRequestException;
import com.bakery.ordersservice.exception.ResourceNotFoundException;
import com.bakery.ordersservice.repository.OrderRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import com.bakery.ordersservice.service.StatsService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class StatsServiceImpl implements StatsService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    private final WorkdayRepository workdayRepository;
    private final OrderRepository orderRepository;
    private final Clock clock;

    public StatsServiceImpl(
            WorkdayRepository workdayRepository, OrderRepository orderRepository, Clock clock) {
        this.workdayRepository = workdayRepository;
        this.orderRepository = orderRepository;
        this.clock = clock;
    }

    @Override
    public StatsSummaryResponse summary(Long workdayId) {
        Workday workday;
        if (workdayId == null) {
            LocalDate today = LocalDate.now(clock);
            workday = workdayRepository.findByDate(today)
                    .orElseThrow(() -> new ResourceNotFoundException("Workday not found"));
        } else {
            workday = workdayRepository.findById(workdayId)
                    .orElseThrow(() -> new ResourceNotFoundException("Workday not found"));
        }
        List<Order> orders = paidOrders(workday.getId());
        return buildSummary(workday, orders);
    }

    @Override
    public List<DailyStatsResponse> workdays(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw new BadRequestException("Invalid date range");
        }
        return workdayRepository.findAllByOrderByDateAsc().stream()
                .filter(workday -> from == null || !workday.getDate().isBefore(from))
                .filter(workday -> to == null || !workday.getDate().isAfter(to))
                .map(this::buildDaily)
                .toList();
    }

    private List<Order> paidOrders(Long workdayId) {
        return orderRepository.findWithItemsByWorkdayIdAndState(workdayId, OrderState.PAID);
    }

    private StatsSummaryResponse buildSummary(Workday workday, List<Order> orders) {
        Map<Long, ProductAccumulator> accumulators = new HashMap<>();
        int[] ordersPerHour = new int[24];
        BigDecimal[] salesPerHour = new BigDecimal[24];
        for (int hour = 0; hour < 24; hour++) {
            salesPerHour[hour] = ZERO;
        }
        BigDecimal totalSales = ZERO;

        for (Order order : orders) {
            BigDecimal orderTotal = order.getTotal() == null ? ZERO : order.getTotal();
            totalSales = totalSales.add(orderTotal);
            int hour = order.getCreatedAt().getHour();
            ordersPerHour[hour]++;
            salesPerHour[hour] = salesPerHour[hour].add(orderTotal);

            for (OrderItem item : order.getItems()) {
                ProductAccumulator accumulator = accumulators.computeIfAbsent(
                        item.getProductId(),
                        id -> new ProductAccumulator(id, item.getProductName(), item.getTypeName()));
                accumulator.unitsSold += item.getQuantity();
                accumulator.orderIds.add(order.getId());
                accumulator.revenue = accumulator.revenue.add(item.getSubtotal());
            }
        }

        List<ProductStatsResponse> products = accumulators.values().stream()
                .map(ProductAccumulator::toResponse)
                .sorted(Comparator.comparingInt(ProductStatsResponse::unitsSold).reversed()
                        .thenComparing(ProductStatsResponse::productId))
                .toList();
        int totalProductsSold = products.stream().mapToInt(ProductStatsResponse::unitsSold).sum();
        ProductStatsResponse mostSold = products.isEmpty() ? null : products.get(0);
        ProductStatsResponse leastSold = products.stream()
                .min(Comparator.comparingInt(ProductStatsResponse::unitsSold)
                        .thenComparing(ProductStatsResponse::productId))
                .orElse(null);

        List<HourStatsResponse> ordersByHour = new ArrayList<>(24);
        for (int hour = 0; hour < 24; hour++) {
            ordersByHour.add(new HourStatsResponse(hour, ordersPerHour[hour], salesPerHour[hour]));
        }

        return new StatsSummaryResponse(
                workday.getId(),
                workday.getDate(),
                orders.size(),
                totalProductsSold,
                totalSales.setScale(2, RoundingMode.HALF_UP),
                averageTicket(totalSales, orders.size()),
                mostSold,
                leastSold,
                products,
                ordersByHour);
    }

    private DailyStatsResponse buildDaily(Workday workday) {
        List<Order> orders = paidOrders(workday.getId());
        int units = 0;
        BigDecimal sales = ZERO;
        for (Order order : orders) {
            sales = sales.add(order.getTotal() == null ? ZERO : order.getTotal());
            for (OrderItem item : order.getItems()) {
                units += item.getQuantity();
            }
        }
        return new DailyStatsResponse(
                workday.getId(),
                workday.getDate(),
                workday.getState(),
                orders.size(),
                units,
                sales.setScale(2, RoundingMode.HALF_UP),
                averageTicket(sales, orders.size()));
    }

    private BigDecimal averageTicket(BigDecimal totalSales, int ordersCount) {
        if (ordersCount == 0) {
            return ZERO;
        }
        return totalSales.divide(BigDecimal.valueOf(ordersCount), 2, RoundingMode.HALF_UP);
    }

    private static final class ProductAccumulator {

        private final Long productId;
        private final String productName;
        private final String typeName;
        private int unitsSold;
        private final Set<Long> orderIds = new HashSet<>();
        private BigDecimal revenue = ZERO;

        private ProductAccumulator(Long productId, String productName, String typeName) {
            this.productId = productId;
            this.productName = productName;
            this.typeName = typeName;
        }

        private ProductStatsResponse toResponse() {
            return new ProductStatsResponse(
                    productId,
                    productName,
                    typeName,
                    unitsSold,
                    orderIds.size(),
                    revenue.setScale(2, RoundingMode.HALF_UP));
        }
    }
}
