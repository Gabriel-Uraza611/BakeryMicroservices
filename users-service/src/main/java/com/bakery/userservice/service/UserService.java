package com.bakery.userservice.service;

import com.bakery.userservice.dto.request.CreateUserRequest;
import com.bakery.userservice.dto.request.UpdateUserRequest;
import com.bakery.userservice.dto.request.UpdateUserPasswordRequest;
import com.bakery.userservice.dto.response.UserResponse;
import java.util.List;

public interface UserService {

    List<UserResponse> findAll();

    UserResponse findById(Long id);

    UserResponse create(CreateUserRequest request);

    UserResponse update(Long id, UpdateUserRequest request);

    void updatePassword(Long id, UpdateUserPasswordRequest request);

    void delete(Long id);
}
