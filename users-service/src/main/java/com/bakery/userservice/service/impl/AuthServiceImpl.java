package com.bakery.userservice.service.impl;

import com.bakery.userservice.client.WorkdayAccessClient;
import com.bakery.userservice.client.WorkdayLoginAccessResponse;
import com.bakery.userservice.dto.request.CreateUserRequest;
import com.bakery.userservice.dto.request.LoginRequest;
import com.bakery.userservice.dto.request.RegisterRequest;
import com.bakery.userservice.dto.response.LoginResponse;
import com.bakery.userservice.dto.response.UserResponse;
import com.bakery.userservice.entity.User;
import com.bakery.userservice.exception.InvalidCredentialsException;
import com.bakery.userservice.exception.WorkdayAccessDeniedException;
import com.bakery.userservice.mapper.UserMapper;
import com.bakery.userservice.repository.UserRepository;
import com.bakery.userservice.security.JwtService;
import com.bakery.userservice.service.AuthService;
import com.bakery.userservice.service.UserService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final WorkdayAccessClient workdayAccessClient;

    public AuthServiceImpl(
            UserRepository userRepository,
            UserService userService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            WorkdayAccessClient workdayAccessClient) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.workdayAccessClient = workdayAccessClient;
    }

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {
        return userService.create(new CreateUserRequest(
                request.name(),
                request.username(),
                request.password(),
                "CASHIER"));
    }

    @Override
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.username())
                .filter(User::isActive)
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        if ("CASHIER".equals(user.getRole().getName())) {
            WorkdayLoginAccessResponse access = workdayAccessClient.checkCashierAccess();
            if (!access.allowed()) {
                String message = access.message() == null || access.message().isBlank()
                        ? "Workday access denied"
                        : access.message();
                throw new WorkdayAccessDeniedException(message);
            }
        }

        String token = jwtService.generateToken(user);
        return new LoginResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                UserMapper.toResponse(user));
    }
}
