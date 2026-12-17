package com.bakery.ordersservice.service.impl;

import com.bakery.ordersservice.dto.request.CloseWorkdayRequest;
import com.bakery.ordersservice.dto.response.WorkdayAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayLoginAccessResponse;
import com.bakery.ordersservice.dto.response.WorkdayResponse;
import com.bakery.ordersservice.entity.OrderState;
import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.entity.WorkdayState;
import com.bakery.ordersservice.exception.BadRequestException;
import com.bakery.ordersservice.exception.ConflictException;
import com.bakery.ordersservice.exception.ResourceNotFoundException;
import com.bakery.ordersservice.exception.WorkdayAccessDeniedException;
import com.bakery.ordersservice.mapper.WorkdayMapper;
import com.bakery.ordersservice.repository.OrderRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import com.bakery.ordersservice.security.AuthenticatedUser;
import com.bakery.ordersservice.service.WorkdayService;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class WorkdayServiceImpl implements WorkdayService {

    private static final DateTimeFormatter MESSAGE_TIME_FORMAT =
            DateTimeFormatter.ofPattern("h:mma", Locale.ENGLISH);

    private final WorkdayRepository workdayRepository;
    private final OrderRepository orderRepository;
    private final Clock clock;
    private final LocalTime startTime;
    private final LocalTime closeTime;
    private final String confirmationPhrase;

    public WorkdayServiceImpl(
            WorkdayRepository workdayRepository,
            OrderRepository orderRepository,
            Clock clock,
            @Value("${app.workday.start-time:06:00}") String startTime,
            @Value("${app.workday.close-time:20:00}") String closeTime,
            @Value("${app.workday.confirmation-phrase:CERRAR JORNADA}") String confirmationPhrase) {
        this.workdayRepository = workdayRepository;
        this.orderRepository = orderRepository;
        this.clock = clock;
        this.startTime = LocalTime.parse(startTime);
        this.closeTime = LocalTime.parse(closeTime);
        this.confirmationPhrase = confirmationPhrase;
    }

    @Override
    public WorkdayLoginAccessResponse loginAccess() {
        LocalDateTime now = LocalDateTime.now(clock);
        Optional<Workday> existing = workdayRepository.findByDate(now.toLocalDate());
        if (now.toLocalTime().isBefore(startTime)) {
            return new WorkdayLoginAccessResponse(
                    false, false, stateOf(existing), accessTimeMessage());
        }
        if (existing.isPresent() && existing.get().getState() == WorkdayState.CLOSED) {
            return new WorkdayLoginAccessResponse(
                    false, false, WorkdayState.CLOSED.name(), "Espera hasta la siguiente jornada");
        }
        if (existing.isPresent() && existing.get().getState() == WorkdayState.OPEN) {
            return new WorkdayLoginAccessResponse(true, false, WorkdayState.OPEN.name(), null);
        }
        return new WorkdayLoginAccessResponse(true, true, null, null);
    }

    @Override
    public WorkdayAccessResponse access() {
        LocalDateTime now = LocalDateTime.now(clock);
        Optional<Workday> existing = workdayRepository.findByDate(now.toLocalDate());
        String startLabel = startTime.format(MESSAGE_TIME_FORMAT).toLowerCase(Locale.ROOT);
        String closeLabel = closeTime.format(MESSAGE_TIME_FORMAT).toLowerCase(Locale.ROOT);
        if (now.toLocalTime().isBefore(startTime)) {
            return new WorkdayAccessResponse(
                    false, false, stateOf(existing), accessTimeMessage(), startLabel, closeLabel);
        }
        if (existing.isPresent() && existing.get().getState() == WorkdayState.CLOSED) {
            return new WorkdayAccessResponse(
                    false, false, WorkdayState.CLOSED.name(),
                    "Espera hasta la siguiente jornada", startLabel, closeLabel);
        }
        if (existing.isPresent() && existing.get().getState() == WorkdayState.OPEN) {
            return new WorkdayAccessResponse(
                    true, false, WorkdayState.OPEN.name(), null, startLabel, closeLabel);
        }
        return new WorkdayAccessResponse(
                false, true, null, null, startLabel, closeLabel);
    }

    @Override
    @Transactional
    public WorkdayResponse start() {
        LocalDateTime now = LocalDateTime.now(clock);
        if (now.toLocalTime().isBefore(startTime)) {
            throw new WorkdayAccessDeniedException(accessTimeMessage());
        }
        Optional<Workday> existing = workdayRepository.findByDate(now.toLocalDate());
        if (existing.isPresent()) {
            if (existing.get().getState() == WorkdayState.CLOSED) {
                throw new ConflictException("Workday is already closed for today");
            }
            return WorkdayMapper.toResponse(existing.get());
        }
        Workday workday = new Workday(now.toLocalDate(), now);
        return WorkdayMapper.toResponse(workdayRepository.save(workday));
    }

    @Override
    public WorkdayResponse current() {
        LocalDateTime now = LocalDateTime.now(clock);
        Workday workday = workdayRepository.findByDate(now.toLocalDate())
                .orElseThrow(() -> new ResourceNotFoundException("No workday exists for today"));
        return WorkdayMapper.toResponse(workday);
    }

    @Override
    @Transactional
    public WorkdayResponse close(CloseWorkdayRequest request, AuthenticatedUser user) {
        LocalDateTime now = LocalDateTime.now(clock);
        Workday workday = workdayRepository.findByDate(now.toLocalDate())
                .orElseThrow(() -> new ResourceNotFoundException("No workday exists for today"));
        if (workday.getState() == WorkdayState.CLOSED) {
            throw new ConflictException("Workday is already closed for today");
        }
        if (now.toLocalTime().isBefore(closeTime)) {
            throw new ConflictException(
                    "Workday can only be closed after " + closeTime);
        }
        if (request == null || !confirmationPhrase.equals(request.confirmation())) {
            throw new BadRequestException("Confirmation phrase is incorrect");
        }
        if (orderRepository.existsByWorkdayIdAndState(workday.getId(), OrderState.OPEN)) {
            throw new ConflictException(
                    "All orders must be PAID or CANCELLED before closing the workday");
        }
        workday.setState(WorkdayState.CLOSED);
        workday.setClosedAt(now);
        workday.setClosedBy(user.id());
        return WorkdayMapper.toResponse(workdayRepository.save(workday));
    }

    private String stateOf(Optional<Workday> workday) {
        return workday.map(value -> value.getState().name()).orElse(null);
    }

    private String accessTimeMessage() {
        String label = startTime.format(MESSAGE_TIME_FORMAT).toLowerCase(Locale.ROOT);
        return "Tendrás acceso a las " + label;
    }
}
