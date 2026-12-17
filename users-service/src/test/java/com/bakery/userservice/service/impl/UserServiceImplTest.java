package com.bakery.userservice.service.impl;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.bakery.userservice.dto.request.UpdateUserRequest;
import com.bakery.userservice.dto.response.UserResponse;
import com.bakery.userservice.entity.Role;
import com.bakery.userservice.entity.User;
import com.bakery.userservice.repository.RoleRepository;
import com.bakery.userservice.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private UserServiceImpl userService;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl(userRepository, roleRepository, passwordEncoder);
    }

    @Test
    void updateDoesNotModifyPasswordHash() {
        Role cashier = new Role("CASHIER");
        cashier.setId(2L);
        User user = new User("Old Name", "olduser", "old-hash", cashier);
        user.setId(5L);
        when(userRepository.findById(5L)).thenReturn(Optional.of(user));
        when(roleRepository.findByName("CASHIER")).thenReturn(Optional.of(cashier));
        when(userRepository.save(user)).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = userService.update(
                5L, new UpdateUserRequest("New Name", "olduser", false, "CASHIER"));

        assertEquals("New Name", response.name());
        assertEquals(false, response.active());
        assertEquals("old-hash", user.getPasswordHash());
        verifyNoInteractions(passwordEncoder);
    }
}
