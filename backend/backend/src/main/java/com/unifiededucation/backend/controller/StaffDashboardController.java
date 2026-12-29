
package com.unifiededucation.backend.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.unifiededucation.backend.dto.StaffDashboardResponse;
import com.unifiededucation.backend.service.StaffDashboardService;

@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasAnyRole('STAFF', 'TEACHER')")
public class StaffDashboardController {

    private final StaffDashboardService staffDashboardService;

    public StaffDashboardController(
            StaffDashboardService staffDashboardService) {

        this.staffDashboardService = staffDashboardService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<StaffDashboardResponse> getDashboard() {

        return ResponseEntity
            .ok()
            .cacheControl(CacheControl.noStore())
            .body(staffDashboardService.getDashboard());
    }
}
