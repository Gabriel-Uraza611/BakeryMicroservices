package com.bakery.userservice.service.impl;

import com.bakery.userservice.dto.response.RoleResponse;
import com.bakery.userservice.entity.Role;
import com.bakery.userservice.exception.ResourceNotFoundException;
import com.bakery.userservice.mapper.RoleMapper;
import com.bakery.userservice.repository.RoleRepository;
import com.bakery.userservice.service.RoleService;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class RoleServiceImpl implements RoleService {

    private final RoleRepository roleRepository;

    public RoleServiceImpl(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    @Override
    public List<RoleResponse> findAll() {
        return roleRepository.findAll().stream()
                .map(RoleMapper::toResponse)
                .toList();
    }

    @Override
    public RoleResponse findById(Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found with id " + id));
        return RoleMapper.toResponse(role);
    }
}
