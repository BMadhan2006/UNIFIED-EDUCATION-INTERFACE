
package com.unifiededucation.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class ActivationRequest {

    @NotBlank(message = "Role is required")
    @Pattern(
        regexp = "STUDENT|STAFF|PARENT",
        message = "Invalid role"
    )
    private String role;

    @NotBlank(message = "Institutional ID is required")
    @Size(max = 255)
    private String profileId;

    public ActivationRequest() {
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getProfileId() {
        return profileId;
    }

    public void setProfileId(String profileId) {
        this.profileId = profileId;
    }
}
