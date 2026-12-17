package com.bakery.userservice.service.impl;

import com.bakery.userservice.dto.request.CreateUserRequest;
import com.bakery.userservice.dto.request.UpdateUserRequest;
import com.bakery.userservice.dto.request.UpdateUserPasswordRequest;
import com.bakery.userservice.dto.response.UserResponse;
import com.bakery.userservice.entity.Role;
import com.bakery.userservice.entity.User;
import com.bakery.userservice.exception.ConflictException;
import com.bakery.userservice.exception.ResourceNotFoundException;
import com.bakery.userservice.mapper.UserMapper;
import com.bakery.userservice.repository.RoleRepository;
import com.bakery.userservice.repository.UserRepository;
import com.bakery.userservice.service.UserService;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public List<UserResponse> findAll() {
        return userRepository.findAll().stream()
                .map(UserMapper::toResponse)
                .toList();
    }

    @Override
    public UserResponse findById(Long id) {
        User user = findUser(id);
        return UserMapper.toResponse(user);
    }

    @Override
    @Transactional
    public UserResponse create(CreateUserRequest request) {
        if (userRepository.existsByUsername(request.username())) {
            throw new ConflictException("Username already exists: " + request.username());
        }

        Role role = findRole(request.role());
        User user = new User(
                request.name(),
                request.username(),
                passwordEncoder.encode(request.password()),
                role);
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserResponse update(Long id, UpdateUserRequest request) {
        User user = findUser(id);
        if (!user.getUsername().equals(request.username())
                && userRepository.existsByUsername(request.username())) {
            throw new ConflictException("Username already exists: " + request.username());
        }

        Role role = findRole(request.role());
        user.setName(request.name());
        user.setUsername(request.username());
        user.setActive(request.active());
        user.setRole(role);
        return UserMapper.toResponse(userRepository.save(user));
    }

    @Override
    @Transactional
    public void updatePassword(Long id, UpdateUserPasswordRequest request) {
        User user = findUser(id);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        userRepository.save(user);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        User user = findUser(id);
        userRepository.delete(user);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id " + id));
    }

    private Role findRole(String roleName) {
        return roleRepository.findByName(roleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + roleName));
    }
}
