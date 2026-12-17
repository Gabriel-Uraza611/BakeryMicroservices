package com.bakery.ordersservice.service.impl;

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
import com.bakery.ordersservice.exception.ResourceNotFoundException;
import com.bakery.ordersservice.exception.WorkdayAccessDeniedException;
import com.bakery.ordersservice.mapper.OrderMapper;
import com.bakery.ordersservice.repository.OrderRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import com.bakery.ordersservice.security.AuthenticatedUser;
import com.bakery.ordersservice.service.OrderService;
import com.bakery.ordersservice.service.OrderTotalsCalculator;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final WorkdayRepository workdayRepository;
    private final CatalogClient catalogClient;
    private final OrderTotalsCalculator totalsCalculator;
    private final Clock clock;
    private final BigDecimal deliveryFee;

    public OrderServiceImpl(
            OrderRepository orderRepository,
            WorkdayRepository workdayRepository,
            CatalogClient catalogClient,
            OrderTotalsCalculator totalsCalculator,
            Clock clock,
            @Value("${app.order.delivery-fee:6000}") String deliveryFee) {
        this.orderRepository = orderRepository;
        this.workdayRepository = workdayRepository;
        this.catalogClient = catalogClient;
        this.totalsCalculator = totalsCalculator;
        this.clock = clock;
        this.deliveryFee = new BigDecimal(deliveryFee).setScale(2, RoundingMode.HALF_UP);
    }

    @Override
    @Transactional
    public OrderResponse create(CreateOrderRequest request, AuthenticatedUser user) {
        LocalDateTime now = LocalDateTime.now(clock);
        Workday workday = currentOpenWorkday(now.toLocalDate());
        Order order = new Order();
        order.setWorkday(workday);
        order.setCashierId(user.id());
        order.setOrderType(request.orderType());
        order.setState(OrderState.OPEN);
        order.setCreatedAt(now);

        if (request.orderType() == OrderType.DINE_IN) {
            if (request.tableNumber() == null || request.tableNumber() <= 0) {
                throw new BadRequestException("Table number is required for DINE_IN orders");
            }
            if (orderRepository.existsByWorkdayIdAndTableNumberAndOrderTypeAndState(
                    workday.getId(), request.tableNumber(), OrderType.DINE_IN, OrderState.OPEN)) {
                throw new ConflictException("Table already has an open order");
            }
            order.setTableNumber(request.tableNumber());
            order.setCustomerLabel(null);
        } else {
            if (request.tableNumber() != null) {
                throw new BadRequestException("Table number must be null for " + request.orderType() + " orders");
            }
            order.setTableNumber(null);
            order.setCustomerLabel("Particular");
        }

        BigDecimal fee = request.orderType() == OrderType.DELIVERY
                ? deliveryFee
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        order.setDeliveryFee(fee);
        order.setTotal(totalsCalculator.orderTotal(order.getItems(), fee));
        return OrderMapper.toResponse(orderRepository.save(order));
    }

    @Override
    public List<OrderSummaryResponse> findAll(
            Long workdayId, OrderState state, String sort, AuthenticatedUser user) {
        LocalDate today = LocalDate.now(clock);
        Workday workday;
        if (workdayId == null) {
            workday = workdayRepository.findByDate(today).orElse(null);
            if (workday == null) {
                return List.of();
            }
        } else {
            workday = workdayRepository.findById(workdayId)
                    .orElseThrow(() -> new ResourceNotFoundException("Workday not found"));
        }
        ensureCanReadWorkday(workday, user);

        List<Order> orders = state == null
                ? orderRepository.findByWorkdayIdOrderByCreatedAtAsc(workday.getId())
                : orderRepository.findByWorkdayIdAndStateOrderByCreatedAtAsc(workday.getId(), state);
        Comparator<Order> comparator = resolveComparator(sort);
        return orders.stream()
                .sorted(comparator)
                .map(OrderMapper::toSummary)
                .toList();
    }

    @Override
    public OrderResponse findById(Long id, AuthenticatedUser user) {
        Order order = findOrder(id);
        ensureCanReadWorkday(order.getWorkday(), user);
        return OrderMapper.toResponse(order);
    }

    @Override
    @Transactional
    public OrderResponse addItem(
            Long orderId,
            AddOrderItemRequest request,
            AuthenticatedUser user,
            String authorizationHeader) {
        Order order = findOrder(orderId);
        ensureWorkdayMutable(order);
        ensureOrderOpen(order, "Only OPEN orders can be modified");

        CatalogProduct product = catalogClient.getProduct(request.productId(), authorizationHeader);
        BigDecimal unitPrice = product.price().setScale(2, RoundingMode.HALF_UP);
        OrderItem item = order.getItems().stream()
                .filter(existing -> existing.getProductId().equals(product.id()))
                .findFirst()
                .orElse(null);
        if (item == null) {
            item = new OrderItem();
            item.setProductId(product.id());
            item.setProductName(product.name());
            item.setTypeName(product.typeName());
            item.setUnitPrice(unitPrice);
            item.setQuantity(request.quantity());
            order.addItem(item);
        } else {
            item.setQuantity(item.getQuantity() + request.quantity());
        }
        item.setSubtotal(totalsCalculator.itemSubtotal(item.getQuantity(), item.getUnitPrice()));
        order.setTotal(totalsCalculator.orderTotal(order.getItems(), order.getDeliveryFee()));
        return OrderMapper.toResponse(orderRepository.save(order));
    }

    @Override
    @Transactional
    public OrderResponse updateItem(
            Long orderId,
            Long itemId,
            UpdateOrderItemRequest request,
            AuthenticatedUser user) {
        Order order = findOrder(orderId);
        ensureWorkdayMutable(order);
        ensureOrderOpen(order, "Only OPEN orders can be modified");
        OrderItem item = findItem(order, itemId);
        item.setQuantity(request.quantity());
        item.setSubtotal(totalsCalculator.itemSubtotal(item.getQuantity(), item.getUnitPrice()));
        order.setTotal(totalsCalculator.orderTotal(order.getItems(), order.getDeliveryFee()));
        return OrderMapper.toResponse(orderRepository.save(order));
    }

    @Override
    @Transactional
    public OrderResponse deleteItem(Long orderId, Long itemId, AuthenticatedUser user) {
        Order order = findOrder(orderId);
        ensureWorkdayMutable(order);
        ensureOrderOpen(order, "Only OPEN orders can be modified");
        OrderItem item = findItem(order, itemId);
        order.removeItem(item);
        order.setTotal(totalsCalculator.orderTotal(order.getItems(), order.getDeliveryFee()));
        return OrderMapper.toResponse(orderRepository.save(order));
    }

    @Override
    @Transactional
    public OrderResponse pay(Long orderId, AuthenticatedUser user) {
        Order order = findOrder(orderId);
        ensureWorkdayMutable(order);
        ensureOrderOpen(order, "Only OPEN orders can be paid");
        order.setState(OrderState.PAID);
        order.setPaidAt(LocalDateTime.now(clock));
        return OrderMapper.toResponse(orderRepository.save(order));
    }

    @Override
    @Transactional
    public OrderResponse cancel(Long orderId, AuthenticatedUser user) {
        Order order = findOrder(orderId);
        ensureWorkdayMutable(order);
        if (order.getState() == OrderState.CANCELLED) {
            throw new ConflictException("Order is already cancelled");
        }
        order.setState(OrderState.CANCELLED);
        order.setCancelledAt(LocalDateTime.now(clock));
        return OrderMapper.toResponse(orderRepository.save(order));
    }

    private Order findOrder(Long id) {
        return orderRepository.findWithItemsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
    }

    private Workday currentOpenWorkday(LocalDate today) {
        Workday workday = workdayRepository.findByDate(today)
                .orElseThrow(() -> new ConflictException("No open workday for today"));
        if (workday.getState() != WorkdayState.OPEN) {
            throw new ConflictException("No open workday for today");
        }
        return workday;
    }

    private void ensureWorkdayMutable(Order order) {
        LocalDate today = LocalDate.now(clock);
        Workday workday = order.getWorkday();
        if (workday == null
                || !workday.getDate().equals(today)
                || workday.getState() != WorkdayState.OPEN) {
            throw new ConflictException("Orders can only be modified during the current open workday");
        }
    }

    private void ensureOrderOpen(Order order, String message) {
        if (order.getState() != OrderState.OPEN) {
            throw new ConflictException(message);
        }
    }

    private void ensureCanReadWorkday(Workday workday, AuthenticatedUser user) {
        if ("CASHIER".equals(user.role())) {
            LocalDate today = LocalDate.now(clock);
            if (!workday.getDate().equals(today) || workday.getState() != WorkdayState.OPEN) {
                throw new WorkdayAccessDeniedException("Cashier can only access the current workday");
            }
        }
    }

    private OrderItem findItem(Order order, Long itemId) {
        return order.getItems().stream()
                .filter(item -> item.getId() != null && item.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Order item not found"));
    }

    private Comparator<Order> resolveComparator(String sort) {
        String value = sort == null || sort.isBlank() ? "createdAt,asc" : sort;
        return switch (value) {
            case "total,desc" -> Comparator.comparing(Order::getTotal).reversed()
                    .thenComparing(Order::getCreatedAt);
            case "total,asc" -> Comparator.comparing(Order::getTotal)
                    .thenComparing(Order::getCreatedAt);
            case "createdAt,desc" -> Comparator.comparing(Order::getCreatedAt).reversed();
            case "createdAt,asc" -> Comparator.comparing(Order::getCreatedAt);
            default -> throw new BadRequestException("Unsupported sort: " + value);
        };
    }
}
