
package com.unifiededucation.backend.controller;

import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.unifiededucation.backend.dto.ActivationRequest;
import com.unifiededucation.backend.service.ActivationCodeService;

@RestController
@RequestMapping("/api/admin/activation")
@PreAuthorize("hasRole('ADMIN')")
public class ActivationCodeController {

    private final ActivationCodeService activationCodeService;

    public ActivationCodeController(
            ActivationCodeService activationCodeService) {

        this.activationCodeService = activationCodeService;
    }

    @PostMapping("/generate")
    public ResponseEntity<Map<String, Object>> generate(
            @Valid @RequestBody ActivationRequest request) {

        String activationCode =
                activationCodeService.generateActivationCode(
                    request.getRole(),
                    request.getProfileId()
                );

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                    "message", "Activation code generated",
                    "role", request.getRole(),
                    "profileId", request.getProfileId(),
                    "activationCode", activationCode,
                    "validityHours", 24
                ));
    }

    @PostMapping("/revoke")
    public ResponseEntity<Map<String, String>> revoke(
            @Valid @RequestBody ActivationRequest request) {

        activationCodeService.revokeActivationCode(
                request.getRole(),
                request.getProfileId()
        );

        return ResponseEntity.ok(
                Map.of(
                    "message", "Activation code revoked",
                    "status", "SUCCESS"
                )
        );
    }
}
