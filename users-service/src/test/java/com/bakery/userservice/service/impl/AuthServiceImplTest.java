package com.bakery.userservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.bakery.userservice.client.WorkdayAccessClient;
import com.bakery.userservice.client.WorkdayLoginAccessResponse;
import com.bakery.userservice.dto.request.CreateUserRequest;
import com.bakery.userservice.dto.request.LoginRequest;
import com.bakery.userservice.dto.request.RegisterRequest;
import com.bakery.userservice.dto.response.LoginResponse;
import com.bakery.userservice.dto.response.UserResponse;
import com.bakery.userservice.entity.Role;
import com.bakery.userservice.entity.User;
import com.bakery.userservice.exception.InvalidCredentialsException;
import com.bakery.userservice.exception.WorkdayAccessDeniedException;
import com.bakery.userservice.exception.WorkdayAccessUnavailableException;
import com.bakery.userservice.repository.UserRepository;
import com.bakery.userservice.security.JwtService;
import com.bakery.userservice.service.UserService;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserService userService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @Mock
    private WorkdayAccessClient workdayAccessClient;

    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        authService = new AuthServiceImpl(
                userRepository, userService, passwordEncoder, jwtService, workdayAccessClient);
    }

    @Test
    void loginReturnsTokenAndUserWhenCredentialsAreValid() {
        Role role = new Role("ADMIN");
        role.setId(1L);
        User user = new User("Admin", "admin", "hash", role);
        user.setId(7L);
        when(userRepository.findByUsername("admin")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "hash")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("jwt-token");
        when(jwtService.getExpirationSeconds()).thenReturn(28800L);

        LoginResponse response = authService.login(new LoginRequest("admin", "secret123"));

        assertEquals("jwt-token", response.token());
        assertEquals("Bearer", response.tokenType());
        assertEquals(28800L, response.expiresInSeconds());
        assertEquals(7L, response.user().id());
        assertEquals("admin", response.user().username());
        assertEquals("ADMIN", response.user().roleName());
        verifyNoInteractions(workdayAccessClient);
    }

    @Test
    void loginRejectsWrongPassword() {
        Role role = new Role("CASHIER");
        User user = new User("Cashier", "cashier", "hash", role);
        when(userRepository.findByUsername("cashier")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong123", "hash")).thenReturn(false);

        assertThrows(InvalidCredentialsException.class,
                () -> authService.login(new LoginRequest("cashier", "wrong123")));
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void loginRejectsUnknownUser() {
        when(userRepository.findByUsername("nobody")).thenReturn(Optional.empty());

        assertThrows(InvalidCredentialsException.class,
                () -> authService.login(new LoginRequest("nobody", "secret123")));
    }

    @Test
    void loginRejectsInactiveUser() {
        Role role = new Role("CASHIER");
        User user = new User("Cashier", "cashier", "hash", role);
        user.setActive(false);
        when(userRepository.findByUsername("cashier")).thenReturn(Optional.of(user));

        assertThrows(InvalidCredentialsException.class,
                () -> authService.login(new LoginRequest("cashier", "secret123")));
    }

    @Test
    void loginAllowsCashierWhenWorkdayAccessIsAllowed() {
        Role role = new Role("CASHIER");
        User user = new User("Cashier", "cashier", "hash", role);
        user.setId(8L);
        when(userRepository.findByUsername("cashier")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "hash")).thenReturn(true);
        when(workdayAccessClient.checkCashierAccess())
                .thenReturn(new WorkdayLoginAccessResponse(true, true, null, null));
        when(jwtService.generateToken(user)).thenReturn("jwt-token");
        when(jwtService.getExpirationSeconds()).thenReturn(28800L);

        LoginResponse response = authService.login(new LoginRequest("cashier", "secret123"));

        assertEquals("jwt-token", response.token());
        assertEquals("CASHIER", response.user().roleName());
    }

    @Test
    void loginRejectsCashierBeforeWorkdayStart() {
        Role role = new Role("CASHIER");
        User user = new User("Cashier", "cashier", "hash", role);
        when(userRepository.findByUsername("cashier")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "hash")).thenReturn(true);
        when(workdayAccessClient.checkCashierAccess())
                .thenReturn(new WorkdayLoginAccessResponse(false, false, null, "Tendrás acceso a las 6:00am"));

        WorkdayAccessDeniedException ex = assertThrows(WorkdayAccessDeniedException.class,
                () -> authService.login(new LoginRequest("cashier", "secret123")));

        assertEquals("Tendrás acceso a las 6:00am", ex.getMessage());
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void loginRejectsCashierWhenWorkdayIsClosed() {
        Role role = new Role("CASHIER");
        User user = new User("Cashier", "cashier", "hash", role);
        when(userRepository.findByUsername("cashier")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "hash")).thenReturn(true);
        when(workdayAccessClient.checkCashierAccess())
                .thenReturn(new WorkdayLoginAccessResponse(false, false, "CLOSED", "Espera hasta la siguiente jornada"));

        WorkdayAccessDeniedException ex = assertThrows(WorkdayAccessDeniedException.class,
                () -> authService.login(new LoginRequest("cashier", "secret123")));

        assertEquals("Espera hasta la siguiente jornada", ex.getMessage());
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void loginFailsForCashierWhenOrdersServiceIsUnavailable() {
        Role role = new Role("CASHIER");
        User user = new User("Cashier", "cashier", "hash", role);
        when(userRepository.findByUsername("cashier")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "hash")).thenReturn(true);
        when(workdayAccessClient.checkCashierAccess())
                .thenThrow(new WorkdayAccessUnavailableException("Could not verify workday access"));

        assertThrows(WorkdayAccessUnavailableException.class,
                () -> authService.login(new LoginRequest("cashier", "secret123")));
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void registerCreatesCashierThroughUserService() {
        UserResponse created = new UserResponse(9L, "New User", "newuser", true, 2L, "CASHIER");
        when(userService.create(any(CreateUserRequest.class))).thenReturn(created);

        UserResponse response = authService.register(
                new RegisterRequest("New User", "newuser", "password123"));

        ArgumentCaptor<CreateUserRequest> captor = ArgumentCaptor.forClass(CreateUserRequest.class);
        verify(userService).create(captor.capture());
        CreateUserRequest sent = captor.getValue();
        assertEquals("New User", sent.name());
        assertEquals("newuser", sent.username());
        assertEquals("password123", sent.password());
        assertEquals("CASHIER", sent.role());
        assertEquals(created, response);
    }
}
