package com.bakery.ordersservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.bakery.ordersservice.client.CatalogClient;
import com.bakery.ordersservice.client.CatalogProduct;
import com.bakery.ordersservice.dto.request.AddOrderItemRequest;
import com.bakery.ordersservice.dto.request.CreateOrderRequest;
import com.bakery.ordersservice.dto.request.UpdateOrderItemRequest;
import com.bakery.ordersservice.dto.response.OrderResponse;
import com.bakery.ordersservice.dto.response.OrderSummaryResponse;
import com.bakery.ordersservice.entity.Order;
import com.bakery.ordersservice.entity.OrderItem;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.entity.OrderType;
import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.entity.WorkdayState;
import com.bakery.ordersservice.exception.BadRequestException;
import com.bakery.ordersservice.exception.ConflictException;
import com.bakery.ordersservice.exception.WorkdayAccessDeniedException;
import com.bakery.ordersservice.repository.OrderRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import com.bakery.ordersservice.security.AuthenticatedUser;
import com.bakery.ordersservice.service.OrderTotalsCalculator;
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
class OrderServiceImplTest {

    private static final ZoneId ZONE = ZoneId.of("America/Bogota");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 17);
    private static final LocalDateTime NOW = LocalDateTime.of(TODAY, LocalTime.of(12, 0));

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private WorkdayRepository workdayRepository;

    @Mock
    private CatalogClient catalogClient;

    private OrderServiceImpl orderService;

    private final AuthenticatedUser cashier = new AuthenticatedUser(2L, "cashier", "CASHIER");

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(NOW.atZone(ZONE).toInstant(), ZONE);
        orderService = new OrderServiceImpl(
                orderRepository,
                workdayRepository,
                catalogClient,
                new OrderTotalsCalculator(),
                clock,
                "6000");
    }

    private Workday workday(WorkdayState state) {
        Workday workday = new Workday(TODAY, LocalDateTime.of(TODAY, LocalTime.of(6, 0)));
        workday.setId(1L);
        workday.setState(state);
        if (state == WorkdayState.CLOSED) {
            workday.setClosedAt(LocalDateTime.of(TODAY, LocalTime.of(20, 0)));
            workday.setClosedBy(9L);
        }
        return workday;
    }

    private Order order(OrderState state, Workday workday) {
        Order order = new Order();
        order.setId(10L);
        order.setWorkday(workday);
        order.setCashierId(2L);
        order.setOrderType(OrderType.TAKEAWAY);
        order.setTableNumber(null);
        order.setCustomerLabel("Particular");
        order.setState(state);
        order.setDeliveryFee(new BigDecimal("0.00"));
        order.setTotal(new BigDecimal("0.00"));
        order.setCreatedAt(NOW);
        return order;
    }

    @Test
    void createDineInRequiresTableNumber() {
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.OPEN)));

        assertThrows(BadRequestException.class, () -> orderService.create(
                new CreateOrderRequest(OrderType.DINE_IN, null), cashier));
        verify(orderRepository, never()).save(any());
    }

    @Test
    void createDineInRejectsOccupiedTable() {
        Workday workday = workday(WorkdayState.OPEN);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday));
        when(orderRepository.existsByWorkdayIdAndTableNumberAndOrderTypeAndState(
                1L, 5, OrderType.DINE_IN, OrderState.OPEN)).thenReturn(true);

        assertThrows(ConflictException.class, () -> orderService.create(
                new CreateOrderRequest(OrderType.DINE_IN, 5), cashier));
        verify(orderRepository, never()).save(any());
    }

    @Test
    void createTakeawayUsesParticularLabelAndZeroDeliveryFee() {
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.OPEN)));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            Order saved = invocation.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        OrderResponse response = orderService.create(
                new CreateOrderRequest(OrderType.TAKEAWAY, null), cashier);

        assertEquals("Particular", response.customerLabel());
        assertNull(response.tableNumber());
        assertEquals(new BigDecimal("0.00"), response.deliveryFee());
        assertEquals(new BigDecimal("0.00"), response.total());
        assertEquals(OrderState.OPEN, response.state());
        assertEquals(2L, response.cashierId());
    }

    @Test
    void createDeliveryAppliesConfiguredFee() {
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.OPEN)));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
            Order saved = invocation.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        OrderResponse response = orderService.create(
                new CreateOrderRequest(OrderType.DELIVERY, null), cashier);

        assertEquals("Particular", response.customerLabel());
        assertEquals(new BigDecimal("6000.00"), response.deliveryFee());
        assertEquals(new BigDecimal("6000.00"), response.total());
    }

    @Test
    void createWithoutOpenWorkdayIsRejected() {
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.CLOSED)));

        assertThrows(ConflictException.class, () -> orderService.create(
                new CreateOrderRequest(OrderType.TAKEAWAY, null), cashier));
    }

    @Test
    void addItemUsesCatalogSnapshotAndCalculatesTotal() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.OPEN));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(catalogClient.getProduct(1L, "Bearer token"))
                .thenReturn(new CatalogProduct(1L, "pandebono", new BigDecimal("2500.00"), 1L, "parva"));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.addItem(
                10L, new AddOrderItemRequest(1L, 2), cashier, "Bearer token");

        assertEquals(1, response.items().size());
        assertEquals("pandebono", response.items().get(0).productName());
        assertEquals("parva", response.items().get(0).typeName());
        assertEquals(new BigDecimal("2500.00"), response.items().get(0).unitPrice());
        assertEquals(new BigDecimal("5000.00"), response.items().get(0).subtotal());
        assertEquals(new BigDecimal("5000.00"), response.total());
    }

    @Test
    void addItemAccumulatesExistingProduct() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.OPEN));
        OrderItem existing = new OrderItem();
        existing.setId(20L);
        existing.setOrder(order);
        existing.setProductId(1L);
        existing.setProductName("pandebono");
        existing.setTypeName("parva");
        existing.setQuantity(1);
        existing.setUnitPrice(new BigDecimal("2500.00"));
        existing.setSubtotal(new BigDecimal("2500.00"));
        order.addItem(existing);
        order.setTotal(new BigDecimal("2500.00"));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(catalogClient.getProduct(1L, "Bearer token"))
                .thenReturn(new CatalogProduct(1L, "pandebono", new BigDecimal("2500.00"), 1L, "parva"));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.addItem(
                10L, new AddOrderItemRequest(1L, 2), cashier, "Bearer token");

        assertEquals(1, response.items().size());
        assertEquals(3, response.items().get(0).quantity());
        assertEquals(new BigDecimal("7500.00"), response.items().get(0).subtotal());
        assertEquals(new BigDecimal("7500.00"), response.total());
    }

    @Test
    void addItemRejectsNonOpenOrder() {
        Order order = order(OrderState.PAID, workday(WorkdayState.OPEN));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));

        assertThrows(ConflictException.class, () -> orderService.addItem(
                10L, new AddOrderItemRequest(1L, 1), cashier, "Bearer token"));
        verify(catalogClient, never()).getProduct(any(), any());
    }

    @Test
    void addItemRejectsClosedWorkday() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.CLOSED));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));

        assertThrows(ConflictException.class, () -> orderService.addItem(
                10L, new AddOrderItemRequest(1L, 1), cashier, "Bearer token"));
    }

    @Test
    void updateItemChangesQuantityAndTotal() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.OPEN));
        OrderItem item = new OrderItem();
        item.setId(20L);
        item.setOrder(order);
        item.setProductId(1L);
        item.setProductName("pandebono");
        item.setTypeName("parva");
        item.setQuantity(1);
        item.setUnitPrice(new BigDecimal("2500.00"));
        item.setSubtotal(new BigDecimal("2500.00"));
        order.addItem(item);
        order.setTotal(new BigDecimal("2500.00"));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.updateItem(
                10L, 20L, new UpdateOrderItemRequest(4), cashier);

        assertEquals(4, response.items().get(0).quantity());
        assertEquals(new BigDecimal("10000.00"), response.items().get(0).subtotal());
        assertEquals(new BigDecimal("10000.00"), response.total());
    }

    @Test
    void deleteItemRecalculatesTotal() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.OPEN));
        OrderItem first = new OrderItem();
        first.setId(20L);
        first.setOrder(order);
        first.setProductId(1L);
        first.setProductName("pandebono");
        first.setTypeName("parva");
        first.setQuantity(1);
        first.setUnitPrice(new BigDecimal("2500.00"));
        first.setSubtotal(new BigDecimal("2500.00"));
        order.addItem(first);
        OrderItem second = new OrderItem();
        second.setId(21L);
        second.setOrder(order);
        second.setProductId(2L);
        second.setProductName("churro");
        second.setTypeName("parva");
        second.setQuantity(2);
        second.setUnitPrice(new BigDecimal("2500.00"));
        second.setSubtotal(new BigDecimal("5000.00"));
        order.addItem(second);
        order.setTotal(new BigDecimal("7500.00"));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.deleteItem(10L, 20L, cashier);

        assertEquals(1, response.items().size());
        assertEquals(21L, response.items().get(0).id());
        assertEquals(new BigDecimal("5000.00"), response.total());
    }

    @Test
    void payMarksOrderAsPaid() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.OPEN));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.pay(10L, cashier);

        assertEquals(OrderState.PAID, response.state());
        assertEquals(NOW, response.paidAt());
    }

    @Test
    void payRejectsNonOpenOrder() {
        Order order = order(OrderState.PAID, workday(WorkdayState.OPEN));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));

        assertThrows(ConflictException.class, () -> orderService.pay(10L, cashier));
    }

    @Test
    void cancelOpenOrderMarksCancelledWithoutPaidAt() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.OPEN));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.cancel(10L, cashier);

        assertEquals(OrderState.CANCELLED, response.state());
        assertNull(response.paidAt());
        assertEquals(NOW, response.cancelledAt());
    }

    @Test
    void cancelPaidOrderPreservesPaidAt() {
        Order order = order(OrderState.PAID, workday(WorkdayState.OPEN));
        order.setPaidAt(NOW.minusMinutes(30));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        OrderResponse response = orderService.cancel(10L, cashier);

        assertEquals(OrderState.CANCELLED, response.state());
        assertEquals(NOW.minusMinutes(30), response.paidAt());
        assertEquals(NOW, response.cancelledAt());
    }

    @Test
    void cancelRejectsClosedWorkday() {
        Order order = order(OrderState.OPEN, workday(WorkdayState.CLOSED));
        when(orderRepository.findWithItemsById(10L)).thenReturn(Optional.of(order));

        assertThrows(ConflictException.class, () -> orderService.cancel(10L, cashier));
    }

    @Test
    void findAllSortsByTotalDescending() {
        Workday workday = workday(WorkdayState.OPEN);
        Order low = order(OrderState.OPEN, workday);
        low.setTotal(new BigDecimal("1000.00"));
        Order high = order(OrderState.OPEN, workday);
        high.setId(11L);
        high.setTotal(new BigDecimal("5000.00"));
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday));
        when(orderRepository.findByWorkdayIdOrderByCreatedAtAsc(1L)).thenReturn(List.of(low, high));

        List<OrderSummaryResponse> result = orderService.findAll(null, null, "total,desc", cashier);

        assertEquals(2, result.size());
        assertEquals(11L, result.get(0).id());
        assertEquals(10L, result.get(1).id());
    }

    @Test
    void cashierCannotListAnotherWorkday() {
        Workday other = workday(WorkdayState.CLOSED);
        other.setId(99L);
        other.setDate(TODAY.minusDays(1));
        when(workdayRepository.findById(99L)).thenReturn(Optional.of(other));

        assertThrows(WorkdayAccessDeniedException.class,
                () -> orderService.findAll(99L, null, null, cashier));
    }
}
