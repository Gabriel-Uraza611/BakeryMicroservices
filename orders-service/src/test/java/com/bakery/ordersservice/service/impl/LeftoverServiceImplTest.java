package com.bakery.ordersservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.bakery.ordersservice.client.CatalogClient;
import com.bakery.ordersservice.client.CatalogProduct;
import com.bakery.ordersservice.dto.request.CreateLeftoverRequest;
import com.bakery.ordersservice.dto.request.UpdateLeftoverRequest;
import com.bakery.ordersservice.dto.response.LeftoverResponse;
import com.bakery.ordersservice.entity.Leftover;
import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.entity.WorkdayState;
import com.bakery.ordersservice.exception.ConflictException;
import com.bakery.ordersservice.exception.WorkdayAccessDeniedException;
import com.bakery.ordersservice.repository.LeftoverRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import com.bakery.ordersservice.security.AuthenticatedUser;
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
class LeftoverServiceImplTest {

    private static final ZoneId ZONE = ZoneId.of("America/Bogota");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 17);
    private static final LocalDateTime NOW = LocalDateTime.of(TODAY, LocalTime.of(18, 0));

    @Mock
    private LeftoverRepository leftoverRepository;

    @Mock
    private WorkdayRepository workdayRepository;

    @Mock
    private CatalogClient catalogClient;

    private LeftoverServiceImpl leftoverService;

    private final AuthenticatedUser cashier = new AuthenticatedUser(2L, "cashier", "CASHIER");
    private final AuthenticatedUser admin = new AuthenticatedUser(1L, "admin", "ADMIN");

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(NOW.atZone(ZONE).toInstant(), ZONE);
        leftoverService = new LeftoverServiceImpl(
                leftoverRepository, workdayRepository, catalogClient, clock);
    }

    private Workday workday(WorkdayState state, LocalDate date) {
        Workday workday = new Workday(date, LocalDateTime.of(date, LocalTime.of(6, 0)));
        workday.setId(1L);
        workday.setState(state);
        if (state == WorkdayState.CLOSED) {
            workday.setClosedAt(LocalDateTime.of(date, LocalTime.of(20, 0)));
            workday.setClosedBy(1L);
        }
        return workday;
    }

    private Leftover leftover(Workday workday) {
        Leftover leftover = new Leftover();
        leftover.setId(10L);
        leftover.setWorkday(workday);
        leftover.setProductId(32L);
        leftover.setProductName("aliñado");
        leftover.setQuantity(3);
        leftover.setNote("mostrador");
        return leftover;
    }

    @Test
    void createRegistersLeftoverWithCatalogSnapshot() {
        when(workdayRepository.findByDate(TODAY))
                .thenReturn(Optional.of(workday(WorkdayState.OPEN, TODAY)));
        when(leftoverRepository.existsByWorkdayIdAndProductId(1L, 32L)).thenReturn(false);
        when(catalogClient.getProduct(32L, "Bearer token"))
                .thenReturn(new CatalogProduct(32L, "aliñado", new BigDecimal("5000.00"), 6L, "pan"));
        when(leftoverRepository.save(any(Leftover.class))).thenAnswer(invocation -> {
            Leftover saved = invocation.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        LeftoverResponse response = leftoverService.create(
                new CreateLeftoverRequest(32L, 3, "mostrador"), cashier, "Bearer token");

        assertEquals(10L, response.id());
        assertEquals(1L, response.workdayId());
        assertEquals(32L, response.productId());
        assertEquals("aliñado", response.productName());
        assertEquals(3, response.quantity());
        assertEquals("mostrador", response.note());
    }

    @Test
    void createRejectsDuplicateProductInWorkday() {
        when(workdayRepository.findByDate(TODAY))
                .thenReturn(Optional.of(workday(WorkdayState.OPEN, TODAY)));
        when(leftoverRepository.existsByWorkdayIdAndProductId(1L, 32L)).thenReturn(true);

        assertThrows(ConflictException.class, () -> leftoverService.create(
                new CreateLeftoverRequest(32L, 3, null), cashier, "Bearer token"));
        verify(catalogClient, never()).getProduct(any(), any());
        verify(leftoverRepository, never()).save(any());
    }

    @Test
    void createRejectsWithoutOpenWorkday() {
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        assertThrows(ConflictException.class, () -> leftoverService.create(
                new CreateLeftoverRequest(32L, 3, null), cashier, "Bearer token"));
        verify(leftoverRepository, never()).save(any());
    }

    @Test
    void createRejectsClosedWorkday() {
        when(workdayRepository.findByDate(TODAY))
                .thenReturn(Optional.of(workday(WorkdayState.CLOSED, TODAY)));

        assertThrows(ConflictException.class, () -> leftoverService.create(
                new CreateLeftoverRequest(32L, 3, null), cashier, "Bearer token"));
        verify(leftoverRepository, never()).save(any());
    }

    @Test
    void updateChangesQuantityAndNote() {
        Workday workday = workday(WorkdayState.OPEN, TODAY);
        Leftover leftover = leftover(workday);
        when(leftoverRepository.findById(10L)).thenReturn(Optional.of(leftover));
        when(leftoverRepository.save(any(Leftover.class))).thenAnswer(invocation -> invocation.getArgument(0));

        LeftoverResponse response = leftoverService.update(
                10L, new UpdateLeftoverRequest(5, "nuevo"), cashier);

        assertEquals(5, response.quantity());
        assertEquals("nuevo", response.note());
    }

    @Test
    void updateRejectsClosedWorkday() {
        Workday workday = workday(WorkdayState.CLOSED, TODAY);
        Leftover leftover = leftover(workday);
        when(leftoverRepository.findById(10L)).thenReturn(Optional.of(leftover));

        assertThrows(ConflictException.class,
                () -> leftoverService.update(10L, new UpdateLeftoverRequest(5, null), admin));
        verify(leftoverRepository, never()).save(any());
    }

    @Test
    void deleteRemovesLeftoverOnOpenWorkday() {
        Workday workday = workday(WorkdayState.OPEN, TODAY);
        Leftover leftover = leftover(workday);
        when(leftoverRepository.findById(10L)).thenReturn(Optional.of(leftover));

        leftoverService.delete(10L, cashier);

        verify(leftoverRepository).delete(leftover);
    }

    @Test
    void deleteRejectsClosedWorkday() {
        Workday workday = workday(WorkdayState.CLOSED, TODAY);
        Leftover leftover = leftover(workday);
        when(leftoverRepository.findById(10L)).thenReturn(Optional.of(leftover));

        assertThrows(ConflictException.class, () -> leftoverService.delete(10L, admin));
        verify(leftoverRepository, never()).delete(any());
    }

    @Test
    void findAllReturnsCurrentWorkdayForCashier() {
        Workday workday = workday(WorkdayState.OPEN, TODAY);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday));
        when(leftoverRepository.findByWorkdayIdOrderByIdAsc(1L)).thenReturn(List.of(leftover(workday)));

        List<LeftoverResponse> result = leftoverService.findAll(null, cashier);

        assertEquals(1, result.size());
        assertEquals(32L, result.get(0).productId());
    }

    @Test
    void findAllRejectsCashierOtherWorkday() {
        Workday other = workday(WorkdayState.CLOSED, TODAY.minusDays(1));
        other.setId(99L);
        when(workdayRepository.findById(99L)).thenReturn(Optional.of(other));

        assertThrows(WorkdayAccessDeniedException.class,
                () -> leftoverService.findAll(99L, cashier));
    }

    @Test
    void findAllAllowsAdminClosedWorkday() {
        Workday other = workday(WorkdayState.CLOSED, TODAY.minusDays(1));
        other.setId(99L);
        when(workdayRepository.findById(99L)).thenReturn(Optional.of(other));
        when(leftoverRepository.findByWorkdayIdOrderByIdAsc(99L))
                .thenReturn(List.of(leftover(other)));

        List<LeftoverResponse> result = leftoverService.findAll(99L, admin);

        assertEquals(1, result.size());
    }

    @Test
    void findAllReturnsEmptyWhenNoCurrentWorkday() {
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        List<LeftoverResponse> result = leftoverService.findAll(null, admin);

        assertTrue(result.isEmpty());
    }
}
