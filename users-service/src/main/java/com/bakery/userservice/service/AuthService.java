package com.bakery.userservice.service;

import com.bakery.userservice.dto.request.LoginRequest;
import com.bakery.userservice.dto.request.RegisterRequest;
import com.bakery.userservice.dto.response.LoginResponse;
import com.bakery.userservice.dto.response.UserResponse;

public interface AuthService {

    UserResponse register(RegisterRequest request);

    LoginResponse login(LoginRequest request);
}
