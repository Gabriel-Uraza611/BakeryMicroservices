package com.bakery.ordersservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.bakery.ordersservice.dto.response.DailyStatsResponse;
import com.bakery.ordersservice.dto.response.ProductStatsResponse;
import com.bakery.ordersservice.dto.response.StatsSummaryResponse;
import com.bakery.ordersservice.entity.Order;
import com.bakery.ordersservice.entity.OrderItem;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.entity.OrderType;
import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.entity.WorkdayState;
import com.bakery.ordersservice.exception.BadRequestException;
import com.bakery.ordersservice.exception.ResourceNotFoundException;
import com.bakery.ordersservice.repository.OrderRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class StatsServiceImplTest {

    private static final ZoneId ZONE = ZoneId.of("America/Bogota");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 17);
    private static final LocalDateTime NOW = LocalDateTime.of(TODAY, LocalTime.of(12, 0));

    @Mock
    private WorkdayRepository workdayRepository;

    @Mock
    private OrderRepository orderRepository;

    private StatsServiceImpl statsService;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(NOW.atZone(ZONE).toInstant(), ZONE);
        statsService = new StatsServiceImpl(workdayRepository, orderRepository, clock);
    }

    private Workday workday(long id, LocalDate date, WorkdayState state) {
        Workday workday = new Workday(date, LocalDateTime.of(date, LocalTime.of(6, 0)));
        workday.setId(id);
        workday.setState(state);
        if (state == WorkdayState.CLOSED) {
            workday.setClosedAt(LocalDateTime.of(date, LocalTime.of(20, 0)));
            workday.setClosedBy(1L);
        }
        return workday;
    }

    private OrderItem item(long productId, String name, String type, int quantity, String unitPrice) {
        OrderItem item = new OrderItem();
        item.setProductId(productId);
        item.setProductName(name);
        item.setTypeName(type);
        item.setQuantity(quantity);
        item.setUnitPrice(new BigDecimal(unitPrice));
        item.setSubtotal(new BigDecimal(unitPrice).multiply(BigDecimal.valueOf(quantity)));
        return item;
    }

    private Order paidOrder(long id, LocalDate date, int hour, String total, OrderItem... items) {
        Order order = new Order();
        order.setId(id);
        order.setWorkday(workday(1L, date, WorkdayState.CLOSED));
        order.setCashierId(2L);
        order.setOrderType(OrderType.TAKEAWAY);
        order.setCustomerLabel("Particular");
        order.setState(OrderState.PAID);
        order.setDeliveryFee(new BigDecimal("0.00"));
        order.setTotal(new BigDecimal(total));
        order.setCreatedAt(LocalDateTime.of(date, LocalTime.of(hour, 0)));
        order.setPaidAt(LocalDateTime.of(date, LocalTime.of(hour, 0)).plusMinutes(5));
        for (OrderItem item : items) {
            order.addItem(item);
        }
        return order;
    }

    @Test
    void summaryAggregatesPaidOrdersAndProductFrequency() {
        LocalDate date = LocalDate.of(2026, 12, 16);
        Workday workday = workday(1L, date, WorkdayState.CLOSED);
        when(workdayRepository.findById(1L)).thenReturn(Optional.of(workday));
        Order first = paidOrder(10L, date, 9, "15000.00",
                item(32L, "aliñado", "pan", 2, "5000.00"),
                item(1L, "pan de yuca", "parva", 1, "5000.00"));
        Order second = paidOrder(11L, date, 9, "10000.00",
                item(32L, "aliñado", "pan", 1, "5000.00"),
                item(2L, "arepa con queso", "parva", 1, "5000.00"));
        when(orderRepository.findWithItemsByWorkdayIdAndState(1L, OrderState.PAID))
                .thenReturn(List.of(first, second));

        StatsSummaryResponse response = statsService.summary(1L);

        assertEquals(1L, response.workdayId());
        assertEquals(date, response.date());
        assertEquals(2, response.totalOrdersPaid());
        assertEquals(5, response.totalProductsSold());
        assertEquals(new BigDecimal("25000.00"), response.totalSales());
        assertEquals(new BigDecimal("12500.00"), response.averageTicket());
        assertEquals(3, response.products().size());
        ProductStatsResponse top = response.products().get(0);
        assertEquals(32L, top.productId());
        assertEquals("aliñado", top.productName());
        assertEquals("pan", top.typeName());
        assertEquals(3, top.unitsSold());
        assertEquals(2, top.ordersCount());
        assertEquals(new BigDecimal("15000.00"), top.revenue());
        assertEquals(32L, response.mostSoldProduct().productId());
        assertEquals(1L, response.leastSoldProduct().productId());
        assertEquals(24, response.ordersByHour().size());
        assertEquals(2, response.ordersByHour().get(9).ordersCount());
        assertEquals(new BigDecimal("25000.00"), response.ordersByHour().get(9).sales());
        assertEquals(0, response.ordersByHour().get(8).ordersCount());
    }

    @Test
    void summaryReturnsEmptyAggregatesWhenNoPaidOrders() {
        LocalDate date = LocalDate.of(2026, 12, 16);
        when(workdayRepository.findById(1L))
                .thenReturn(Optional.of(workday(1L, date, WorkdayState.CLOSED)));
        when(orderRepository.findWithItemsByWorkdayIdAndState(1L, OrderState.PAID))
                .thenReturn(List.of());

        StatsSummaryResponse response = statsService.summary(1L);

        assertEquals(0, response.totalOrdersPaid());
        assertEquals(0, response.totalProductsSold());
        assertEquals(new BigDecimal("0.00"), response.totalSales());
        assertEquals(new BigDecimal("0.00"), response.averageTicket());
        assertTrue(response.products().isEmpty());
        assertNull(response.mostSoldProduct());
        assertNull(response.leastSoldProduct());
        assertEquals(24, response.ordersByHour().size());
        assertEquals(0, response.ordersByHour().get(0).ordersCount());
    }

    @Test
    void summaryUsesTodayWorkdayWhenWorkdayIdMissing() {
        Workday today = workday(5L, TODAY, WorkdayState.OPEN);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(today));
        when(orderRepository.findWithItemsByWorkdayIdAndState(5L, OrderState.PAID))
                .thenReturn(List.of());

        StatsSummaryResponse response = statsService.summary(null);

        assertEquals(5L, response.workdayId());
        assertEquals(TODAY, response.date());
    }

    @Test
    void summaryRejectsMissingTodayWorkday() {
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> statsService.summary(null));
    }

    @Test
    void summaryRejectsUnknownWorkdayId() {
        when(workdayRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> statsService.summary(99L));
    }

    @Test
    void summaryOnlyQueriesPaidOrders() {
        LocalDate date = LocalDate.of(2026, 12, 16);
        when(workdayRepository.findById(1L))
                .thenReturn(Optional.of(workday(1L, date, WorkdayState.CLOSED)));
        when(orderRepository.findWithItemsByWorkdayIdAndState(1L, OrderState.PAID))
                .thenReturn(List.of());

        statsService.summary(1L);

        verify(orderRepository).findWithItemsByWorkdayIdAndState(1L, OrderState.PAID);
    }

    @Test
    void workdaysReturnsComparisonFilteredByRange() {
        LocalDate day15 = LocalDate.of(2026, 12, 15);
        LocalDate day16 = LocalDate.of(2026, 12, 16);
        LocalDate day17 = LocalDate.of(2026, 12, 17);
        when(workdayRepository.findAllByOrderByDateAsc()).thenReturn(List.of(
                workday(1L, day15, WorkdayState.CLOSED),
                workday(2L, day16, WorkdayState.CLOSED),
                workday(3L, day17, WorkdayState.OPEN)));
        when(orderRepository.findWithItemsByWorkdayIdAndState(2L, OrderState.PAID))
                .thenReturn(List.of(paidOrder(10L, day16, 10, "10000.00",
                        item(32L, "aliñado", "pan", 2, "5000.00"))));
        when(orderRepository.findWithItemsByWorkdayIdAndState(3L, OrderState.PAID))
                .thenReturn(List.of());

        List<DailyStatsResponse> result = statsService.workdays(day16, day17);

        assertEquals(2, result.size());
        DailyStatsResponse first = result.get(0);
        assertEquals(2L, first.workdayId());
        assertEquals(day16, first.date());
        assertEquals(1, first.totalOrdersPaid());
        assertEquals(2, first.totalProductsSold());
        assertEquals(new BigDecimal("10000.00"), first.totalSales());
        assertEquals(new BigDecimal("10000.00"), first.averageTicket());
        DailyStatsResponse second = result.get(1);
        assertEquals(3L, second.workdayId());
        assertEquals(0, second.totalOrdersPaid());
        assertEquals(new BigDecimal("0.00"), second.totalSales());
    }

    @Test
    void workdaysRejectsInvalidRange() {
        assertThrows(BadRequestException.class,
                () -> statsService.workdays(TODAY, TODAY.minusDays(1)));
    }

    @Test
    void workdaysWithNoWorkdaysReturnsEmpty() {
        when(workdayRepository.findAllByOrderByDateAsc()).thenReturn(List.of());

        assertTrue(statsService.workdays(null, null).isEmpty());
    }
}
