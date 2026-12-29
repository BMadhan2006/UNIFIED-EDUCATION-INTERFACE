
package com.unifiededucation.backend.service;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.unifiededucation.backend.dto.SignupRequest;

import com.unifiededucation.backend.model.ActivationCode;
import com.unifiededucation.backend.model.Student;
import com.unifiededucation.backend.model.Teacher;
import com.unifiededucation.backend.model.Parent;
import com.unifiededucation.backend.model.User;

import com.unifiededucation.backend.repository.ActivationCodeRepository;
import com.unifiededucation.backend.repository.StudentRepository;
import com.unifiededucation.backend.repository.TeacherRepository;
import com.unifiededucation.backend.repository.ParentRepository;
import com.unifiededucation.backend.repository.UserRepository;

@Service
public class RegistrationService {

    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final ParentRepository parentRepository;
    private final UserRepository userRepository;
    private final ActivationCodeRepository activationCodeRepository;
    private final PasswordEncoder passwordEncoder;

    public RegistrationService(
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            ParentRepository parentRepository,
            UserRepository userRepository,
            ActivationCodeRepository activationCodeRepository,
            PasswordEncoder passwordEncoder) {

        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.parentRepository = parentRepository;
        this.userRepository = userRepository;
        this.activationCodeRepository = activationCodeRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void register(SignupRequest request) {

        validateRequest(request);

        String role = request.getRole()
                .trim().toUpperCase(Locale.ROOT);

        String institutionalId =
                request.getProfileId().trim();

        String email = request.getEmail()
                .trim().toLowerCase(Locale.ROOT);

        String username = request.getUsername()
                .trim().toLowerCase(Locale.ROOT);

        switch (role) {

            case "STUDENT" -> {

                Student student = studentRepository
                        .findOneByStudentId(institutionalId)
                        .orElseThrow(this::invalidRegistration);

                validateProfile(
                        student.getUserId(),
                        student.getEmail(),
                        email);

                User user = createVerifiedAccount(
                        request,
                        role,
                        student.getId(),
                        username,
                        email);

                student.setUserId(user.getId());

                studentRepository.save(student);
            }

            case "STAFF" -> {

                Teacher teacher = teacherRepository
                        .findOneByTeacherId(institutionalId)
                        .orElseThrow(this::invalidRegistration);

                validateProfile(
                        teacher.getUserId(),
                        teacher.getEmail(),
                        email);

                User user = createVerifiedAccount(
                        request,
                        role,
                        teacher.getId(),
                        username,
                        email);

                teacher.setUserId(user.getId());

                teacherRepository.save(teacher);
            }

            case "PARENT" -> {

                Parent parent = parentRepository
                        .findOneByParentId(institutionalId)
                        .orElseThrow(this::invalidRegistration);

                validateProfile(
                        parent.getUserId(),
                        parent.getEmail(),
                        email);

                User user = createVerifiedAccount(
                        request,
                        role,
                        parent.getId(),
                        username,
                        email);

                parent.setUserId(user.getId());

                parentRepository.save(parent);
            }

            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid registration role");
        }
    }

    private User createVerifiedAccount(
            SignupRequest request,
            String role,
            Long profileId,
            String username,
            String email) {

        ActivationCode activationCode =
                activationCodeRepository
                    .findForUpdate(role, profileId)
                    .orElseThrow(this::invalidRegistration);

        LocalDateTime now = LocalDateTime.now();

        if (activationCode.getUsedAt() != null
                || activationCode.getRevokedAt() != null
                || activationCode.getExpiresAt() == null
                || !activationCode.getExpiresAt().isAfter(now)) {

            throw invalidRegistration();
        }

        if (!passwordEncoder.matches(
                request.getActivationCode().trim(),
                activationCode.getCodeHash())) {

            throw invalidRegistration();
        }

        if (userRepository.existsByUsernameIgnoreCase(username)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Username is already taken");
        }

        if (userRepository.existsByEmailIgnoreCase(email)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered");
        }

        User user = new User();

        user.setUsername(username);
        user.setEmail(email);

        user.setPassword(
                passwordEncoder.encode(request.getPassword()));

        user.setRole(role);
        user.setCreatedAt(now);

        User savedUser = userRepository.saveAndFlush(user);

        activationCode.setUsedAt(LocalDateTime.now());

        activationCodeRepository.save(activationCode);

        return savedUser;
    }

    private void validateProfile(
            Long userId,
            String registeredEmail,
            String submittedEmail) {

        if (userId != null
                || registeredEmail == null
                || !registeredEmail.trim()
                    .equalsIgnoreCase(submittedEmail)) {

            throw invalidRegistration();
        }
    }

    private void validateRequest(SignupRequest request) {

        if (request == null
                || isBlank(request.getRole())
                || isBlank(request.getProfileId())
                || isBlank(request.getEmail())
                || isBlank(request.getActivationCode())
                || isBlank(request.getUsername())
                || isBlank(request.getPassword())
                || isBlank(request.getConfirmPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "All registration fields are required");
        }

        if (!request.getUsername().trim()
                .matches("^[a-zA-Z0-9._-]{4,30}$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid username format");
        }

        if (request.getProfileId().length() > 255
                || request.getEmail().length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid registration details");
        }

        if (!request.getActivationCode().trim()
                .matches("^[A-Za-z0-9_-]{32}$")) {

            throw invalidRegistration();
        }

        if (!request.getPassword()
                .equals(request.getConfirmPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Passwords do not match");
        }

        if (request.getPassword().length() < 8
                || request.getPassword()
                    .getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters "
                    + "and must not exceed 72 UTF-8 bytes");
        }
    }

    private boolean isBlank(String value) {

        return value == null || value.isBlank();
    }

    private ResponseStatusException invalidRegistration() {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Invalid registration details or activation code");
    }
}
