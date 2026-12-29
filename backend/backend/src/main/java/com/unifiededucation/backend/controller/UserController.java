
package com.unifiededucation.backend.controller;

import java.util.List;
import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.model.User;
import com.unifiededucation.backend.service.UserService;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    public record SafeUserResponse(
            Long id,
            String username,
            String email,
            String role,
            LocalDateTime createdAt) {
    }

    @GetMapping
    public List<SafeUserResponse> getAllUsers() {

        return userService.getAllUsers()
                .stream()
                .map(this::toSafeResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public SafeUserResponse getUserById(
            @PathVariable Long id) {

        User user = userService.getUserById(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        return toSafeResponse(user);
    }

    private SafeUserResponse toSafeResponse(User user) {

        return new SafeUserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt()
        );
    }
}
