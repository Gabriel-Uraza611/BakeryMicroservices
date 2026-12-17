package com.bakery.ordersservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.bakery.ordersservice.dto.request.CloseWorkdayRequest;
import com.bakery.ordersservice.dto.response.WorkdayAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayLoginAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayResponse;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.entity.WorkdayState;
import com.bakery.ordersservice.exception.BadRequestException;
import com.bakery.ordersservice.exception.ConflictException;
import com.bakery.ordersservice.exception.WorkdayAccessDeniedException;
import com.bakery.ordersservice.repository.OrderRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import com.bakery.ordersservice.security.AuthenticatedUser;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class WorkdayServiceImplTest {

    private static final ZoneId ZONE = ZoneId.of("America/Bogota");
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 17);

    @Mock
    private WorkdayRepository workdayRepository;

    @Mock
    private OrderRepository orderRepository;

    private WorkdayServiceImpl serviceAt(int hour, int minute) {
        Clock clock = Clock.fixed(
                LocalDateTime.of(TODAY, java.time.LocalTime.of(hour, minute)).atZone(ZONE).toInstant(),
                ZONE);
        return new WorkdayServiceImpl(
                workdayRepository, orderRepository, clock, "06:00", "20:00", "CERRAR JORNADA");
    }

    private Workday workday(WorkdayState state) {
        Workday workday = new Workday(TODAY, LocalDateTime.of(TODAY, java.time.LocalTime.of(6, 0)));
        workday.setId(1L);
        workday.setState(state);
        if (state == WorkdayState.CLOSED) {
            workday.setClosedAt(LocalDateTime.of(TODAY, java.time.LocalTime.of(20, 0)));
            workday.setClosedBy(9L);
        }
        return workday;
    }

    @Test
    void loginAccessBeforeStartIsDenied() {
        WorkdayServiceImpl service = serviceAt(5, 59);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        WorkdayLoginAccessResponse response = service.loginAccess();

        assertFalse(response.allowed());
        assertFalse(response.canStart());
        assertEquals("Tendrás acceso a las 6:00am", response.message());
    }

    @Test
    void loginAccessAfterStartWithoutWorkdayAllowsCashierToStart() {
        WorkdayServiceImpl service = serviceAt(6, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        WorkdayLoginAccessResponse response = service.loginAccess();

        assertTrue(response.allowed());
        assertTrue(response.canStart());
        assertNull(response.message());
    }

    @Test
    void loginAccessWhenWorkdayIsClosedIsDenied() {
        WorkdayServiceImpl service = serviceAt(21, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.CLOSED)));

        WorkdayLoginAccessResponse response = service.loginAccess();

        assertFalse(response.allowed());
        assertEquals("Espera hasta la siguiente jornada", response.message());
    }

    @Test
    void loginAccessWhenWorkdayIsOpenIsAllowed() {
        WorkdayServiceImpl service = serviceAt(9, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.OPEN)));

        WorkdayLoginAccessResponse response = service.loginAccess();

        assertTrue(response.allowed());
        assertFalse(response.canStart());
        assertNull(response.message());
    }

    @Test
    void accessBeforeStartBlocksCashierModule() {
        WorkdayServiceImpl service = serviceAt(5, 59);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        WorkdayAccessResponse response = service.access();

        assertFalse(response.canEnterCashier());
        assertFalse(response.canStart());
        assertEquals("Tendrás acceso a las 6:00am", response.message());
    }

    @Test
    void accessAfterStartWithoutWorkdayOffersStart() {
        WorkdayServiceImpl service = serviceAt(6, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());

        WorkdayAccessResponse response = service.access();

        assertFalse(response.canEnterCashier());
        assertTrue(response.canStart());
        assertNull(response.message());
    }

    @Test
    void startBeforeStartTimeIsRejected() {
        WorkdayServiceImpl service = serviceAt(5, 59);

        WorkdayAccessDeniedException ex = assertThrows(
                WorkdayAccessDeniedException.class, service::start);

        assertEquals("Tendrás acceso a las 6:00am", ex.getMessage());
        verify(workdayRepository, never()).save(any());
    }

    @Test
    void startCreatesOpenWorkdayForToday() {
        WorkdayServiceImpl service = serviceAt(6, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.empty());
        when(workdayRepository.save(any(Workday.class))).thenAnswer(invocation -> {
            Workday saved = invocation.getArgument(0);
            saved.setId(5L);
            return saved;
        });

        WorkdayResponse response = service.start();

        assertEquals(5L, response.id());
        assertEquals(TODAY, response.date());
        assertEquals(WorkdayState.OPEN, response.state());
        assertEquals(LocalDateTime.of(TODAY, java.time.LocalTime.of(6, 0)), response.openedAt());
    }

    @Test
    void startReturnsExistingOpenWorkday() {
        WorkdayServiceImpl service = serviceAt(9, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.OPEN)));

        WorkdayResponse response = service.start();

        assertEquals(1L, response.id());
        verify(workdayRepository, never()).save(any());
    }

    @Test
    void startRejectsClosedWorkday() {
        WorkdayServiceImpl service = serviceAt(21, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.CLOSED)));

        assertThrows(ConflictException.class, service::start);
    }

    @Test
    void closeBeforeCloseTimeIsRejected() {
        WorkdayServiceImpl service = serviceAt(19, 59);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.OPEN)));

        assertThrows(ConflictException.class, () -> service.close(
                new CloseWorkdayRequest("CERRAR JORNADA"), new AuthenticatedUser(9L, "admin", "ADMIN")));
    }

    @Test
    void closeWithWrongConfirmationIsRejected() {
        WorkdayServiceImpl service = serviceAt(20, 0);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday(WorkdayState.OPEN)));

        assertThrows(BadRequestException.class, () -> service.close(
                new CloseWorkdayRequest("cerrar jornada"), new AuthenticatedUser(9L, "admin", "ADMIN")));
        verify(workdayRepository, never()).save(any());
    }

    @Test
    void closeWithOpenOrdersIsRejected() {
        WorkdayServiceImpl service = serviceAt(20, 0);
        Workday workday = workday(WorkdayState.OPEN);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday));
        when(orderRepository.existsByWorkdayIdAndState(1L, OrderState.OPEN)).thenReturn(true);

        assertThrows(ConflictException.class, () -> service.close(
                new CloseWorkdayRequest("CERRAR JORNADA"), new AuthenticatedUser(9L, "admin", "ADMIN")));
        assertEquals(WorkdayState.OPEN, workday.getState());
    }

    @Test
    void closeMarksWorkdayClosedWithUserAndTime() {
        WorkdayServiceImpl service = serviceAt(20, 0);
        Workday workday = workday(WorkdayState.OPEN);
        when(workdayRepository.findByDate(TODAY)).thenReturn(Optional.of(workday));
        when(orderRepository.existsByWorkdayIdAndState(1L, OrderState.OPEN)).thenReturn(false);
        when(workdayRepository.save(any(Workday.class))).thenAnswer(invocation -> invocation.getArgument(0));

        WorkdayResponse response = service.close(
                new CloseWorkdayRequest("CERRAR JORNADA"), new AuthenticatedUser(9L, "admin", "ADMIN"));

        assertEquals(WorkdayState.CLOSED, response.state());
        assertEquals(9L, response.closedBy());
        assertEquals(LocalDateTime.of(TODAY, java.time.LocalTime.of(20, 0)), response.closedAt());
    }
}
