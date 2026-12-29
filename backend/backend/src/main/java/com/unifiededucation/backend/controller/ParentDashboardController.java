
package com.unifiededucation.backend.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.unifiededucation.backend.dto.ParentDashboardResponse;
import com.unifiededucation.backend.service.ParentDashboardService;

@RestController
@RequestMapping("/api/parent")
@PreAuthorize("hasRole('PARENT')")
public class ParentDashboardController {

    private final ParentDashboardService parentDashboardService;

    public ParentDashboardController(
            ParentDashboardService parentDashboardService) {

        this.parentDashboardService = parentDashboardService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ParentDashboardResponse> getDashboard() {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(parentDashboardService.getDashboard());
    }
}
