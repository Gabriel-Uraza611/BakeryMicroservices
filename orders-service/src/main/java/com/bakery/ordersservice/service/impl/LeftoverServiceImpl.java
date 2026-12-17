package com.bakery.ordersservice.service.impl;

import com.bakery.ordersservice.client.CatalogClient;
import com.bakery.ordersservice.client.CatalogProduct;
import com.bakery.ordersservice.dto.request.CreateLeftoverRequest;
import com.bakery.ordersservice.dto.request.UpdateLeftoverRequest;
import com.bakery.ordersservice.dto.response.LeftoverResponse;
import com.bakery.ordersservice.entity.Leftover;
import com.bakery.ordersservice.entity.Workday;
import com.bakery.ordersservice.entity.WorkdayState;
import com.bakery.ordersservice.exception.ConflictException;
import com.bakery.ordersservice.exception.ResourceNotFoundException;
import com.bakery.ordersservice.exception.WorkdayAccessDeniedException;
import com.bakery.ordersservice.mapper.LeftoverMapper;
import com.bakery.ordersservice.repository.LeftoverRepository;
import com.bakery.ordersservice.repository.WorkdayRepository;
import com.bakery.ordersservice.security.AuthenticatedUser;
import com.bakery.ordersservice.service.LeftoverService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LeftoverServiceImpl implements LeftoverService {

    private final LeftoverRepository leftoverRepository;
    private final WorkdayRepository workdayRepository;
    private final CatalogClient catalogClient;
    private final Clock clock;

    public LeftoverServiceImpl(
            LeftoverRepository leftoverRepository,
            WorkdayRepository workdayRepository,
            CatalogClient catalogClient,
            Clock clock) {
        this.leftoverRepository = leftoverRepository;
        this.workdayRepository = workdayRepository;
        this.catalogClient = catalogClient;
        this.clock = clock;
    }

    @Override
    public List<LeftoverResponse> findAll(Long workdayId, AuthenticatedUser user) {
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
        ensureCanRead(workday, user, today);
        return leftoverRepository.findByWorkdayIdOrderByIdAsc(workday.getId()).stream()
                .map(LeftoverMapper::toResponse)
                .toList();
    }

    @Override
    public LeftoverResponse findById(Long id, AuthenticatedUser user) {
        Leftover leftover = findLeftover(id);
        ensureCanRead(leftover.getWorkday(), user, LocalDate.now(clock));
        return LeftoverMapper.toResponse(leftover);
    }

    @Override
    @Transactional
    public LeftoverResponse create(
            CreateLeftoverRequest request, AuthenticatedUser user, String authorizationHeader) {
        Workday workday = currentOpenWorkday();
        if (leftoverRepository.existsByWorkdayIdAndProductId(workday.getId(), request.productId())) {
            throw new ConflictException("Product already registered as leftover for this workday");
        }
        CatalogProduct product = catalogClient.getProduct(request.productId(), authorizationHeader);
        Leftover leftover = new Leftover();
        leftover.setWorkday(workday);
        leftover.setProductId(product.id());
        leftover.setProductName(product.name());
        leftover.setQuantity(request.quantity());
        leftover.setNote(request.note());
        return LeftoverMapper.toResponse(leftoverRepository.save(leftover));
    }

    @Override
    @Transactional
    public LeftoverResponse update(Long id, UpdateLeftoverRequest request, AuthenticatedUser user) {
        Leftover leftover = findLeftover(id);
        ensureWorkdayMutable(leftover.getWorkday());
        leftover.setQuantity(request.quantity());
        leftover.setNote(request.note());
        return LeftoverMapper.toResponse(leftoverRepository.save(leftover));
    }

    @Override
    @Transactional
    public void delete(Long id, AuthenticatedUser user) {
        Leftover leftover = findLeftover(id);
        ensureWorkdayMutable(leftover.getWorkday());
        leftoverRepository.delete(leftover);
    }

    private Leftover findLeftover(Long id) {
        return leftoverRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leftover not found"));
    }

    private Workday currentOpenWorkday() {
        LocalDate today = LocalDate.now(clock);
        Workday workday = workdayRepository.findByDate(today)
                .orElseThrow(() -> new ConflictException("No open workday for today"));
        if (workday.getState() != WorkdayState.OPEN) {
            throw new ConflictException("No open workday for today");
        }
        return workday;
    }

    private void ensureWorkdayMutable(Workday workday) {
        LocalDate today = LocalDate.now(clock);
        if (workday == null
                || !workday.getDate().equals(today)
                || workday.getState() != WorkdayState.OPEN) {
            throw new ConflictException(
                    "Leftovers can only be modified during the current open workday");
        }
    }

    private void ensureCanRead(Workday workday, AuthenticatedUser user, LocalDate today) {
        if ("CASHIER".equals(user.role())) {
            if (!workday.getDate().equals(today) || workday.getState() != WorkdayState.OPEN) {
                throw new WorkdayAccessDeniedException("Cashier can only access the current workday");
            }
        }
    }
}
