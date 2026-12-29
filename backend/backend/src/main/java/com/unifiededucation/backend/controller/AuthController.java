
package com.unifiededucation.backend.controller;

import jakarta.validation.Valid;
import org.springframework.validation.BindingResult;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.dto.LoginRequest;
import com.unifiededucation.backend.dto.LoginResponse;
import com.unifiededucation.backend.model.User;
import com.unifiededucation.backend.repository.UserRepository;
import com.unifiededucation.backend.security.JwtService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostMapping("/login")
    public LoginResponse login(
            @Valid @RequestBody LoginRequest request,
            BindingResult validation) {

        if (request.getUsername() == null
                || request.getUsername().isBlank()
                || request.getPassword() == null
                || request.getPassword().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Username and password are required"
            );
        }

        if (validation.hasErrors()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid username or password format");
        }

        User user = userRepository
                .findByUsername(request.getUsername())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Invalid username or password"
                        )
                );

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid username or password"
            );
        }

        String role = user.getRole();

        if (role == null || !(
                role.equals("ADMIN")
                || role.equals("STUDENT")
                || role.equals("TEACHER")
                || role.equals("STAFF")
                || role.equals("PARENT"))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Invalid account role"
            );
        }

        String token = jwtService.generateToken(
                user.getUsername()
        );

        return new LoginResponse(
                "Login Success",
                token,
                role
        );
    }
}
