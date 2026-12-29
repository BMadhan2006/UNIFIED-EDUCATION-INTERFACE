
package com.unifiededucation.backend.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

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
public class ActivationCodeService {

    private final ActivationCodeRepository activationCodeRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final ParentRepository parentRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final SecureRandom secureRandom = new SecureRandom();

    private static final int VALIDITY_HOURS = 24;

    public ActivationCodeService(
            ActivationCodeRepository activationCodeRepository,
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            ParentRepository parentRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        this.activationCodeRepository = activationCodeRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.parentRepository = parentRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public String generateActivationCode(
            String role, String institutionalId) {

        String normalizedRole = normalizeRole(role);

        User admin = getCurrentAdmin();

        Long profileId = resolveUnregisteredProfile(
                normalizedRole, institutionalId);

        byte[] randomBytes = new byte[24];
        secureRandom.nextBytes(randomBytes);

        String rawCode = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        LocalDateTime now = LocalDateTime.now();

        ActivationCode activationCode =
                activationCodeRepository
                    .findForUpdate(normalizedRole, profileId)
                    .orElseGet(ActivationCode::new);

        activationCode.setRole(normalizedRole);
        activationCode.setProfileId(profileId);

        activationCode.setCodeHash(
                passwordEncoder.encode(rawCode));

        activationCode.setCreatedAt(now);

        activationCode.setExpiresAt(
                now.plusHours(VALIDITY_HOURS));

        activationCode.setUsedAt(null);
        activationCode.setRevokedAt(null);
        activationCode.setCreatedBy(admin.getId());

        activationCodeRepository.save(activationCode);

        return rawCode;
    }

    @Transactional
    @PreAuthorize("hasRole('ADMIN')")
    public void revokeActivationCode(
            String role, String institutionalId) {

        String normalizedRole = normalizeRole(role);

        getCurrentAdmin();

        Long profileId = resolveUnregisteredProfile(
                normalizedRole, institutionalId);

        ActivationCode activationCode =
                activationCodeRepository
                    .findForUpdate(normalizedRole, profileId)
                    .orElseThrow(() ->
                        new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Activation code not found"));

        if (activationCode.getUsedAt() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Activation code already used");
        }

        activationCode.setRevokedAt(LocalDateTime.now());

        activationCodeRepository.save(activationCode);
    }

    private String normalizeRole(String role) {

        if (role == null || role.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Role is required");
        }

        String normalizedRole =
                role.trim().toUpperCase(Locale.ROOT);

        if (!normalizedRole.equals("STUDENT")
                && !normalizedRole.equals("STAFF")
                && !normalizedRole.equals("PARENT")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid activation role");
        }

        return normalizedRole;
    }

    private User getCurrentAdmin() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                    .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Authentication required");
        }

        User admin = userRepository
                .findByUsername(authentication.getName())
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid account"));

        if (!"ADMIN".equals(admin.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrator access required");
        }

        return admin;
    }

    private Long resolveUnregisteredProfile(
            String role, String institutionalId) {

        if (institutionalId == null
                || institutionalId.isBlank()
                || institutionalId.length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid institutional ID");
        }

        String profileId = institutionalId.trim();

        return switch (role) {

            case "STUDENT" -> {

                Student student = studentRepository
                        .findOneByStudentId(profileId)
                        .orElseThrow(() ->
                            new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Student not found"));

                validateProfile(
                        student.getUserId(),
                        student.getEmail());

                yield student.getId();
            }

            case "STAFF" -> {

                Teacher teacher = teacherRepository
                        .findOneByTeacherId(profileId)
                        .orElseThrow(() ->
                            new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Staff member not found"));

                validateProfile(
                        teacher.getUserId(),
                        teacher.getEmail());

                yield teacher.getId();
            }

            case "PARENT" -> {

                Parent parent = parentRepository
                        .findOneByParentId(profileId)
                        .orElseThrow(() ->
                            new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Parent not found"));

                validateProfile(
                        parent.getUserId(),
                        parent.getEmail());

                yield parent.getId();
            }

            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid role");
        };
    }

    private void validateProfile(Long userId, String email) {

        if (userId != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Profile already registered");
        }

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Profile has no registered email");
        }

        if (userRepository.existsByEmailIgnoreCase(
                email.trim())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already linked to an account");
        }
    }
}
