
package com.unifiededucation.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class SignupRequest {

    @NotBlank(message = "Role is required")
    @Pattern(
        regexp = "STUDENT|STAFF|PARENT",
        message = "Invalid registration role"
    )
    private String role;

    @NotBlank(message = "Institutional ID is required")
    @Size(max = 255)
    private String profileId;

    @NotBlank(message = "Email is required")
    @Email(message = "Enter a valid email address")
    @Size(max = 255)
    private String email;

    @NotBlank(message = "Activation code is required")
    @Size(max = 128)
    private String activationCode;

    @NotBlank(message = "Username is required")
    @Pattern(
        regexp = "^[a-zA-Z0-9._-]{4,30}$",
        message = "Username must contain 4 to 30 valid characters"
    )
    private String username;

    @NotBlank(message = "Password is required")
    @Size(
        min = 8,
        max = 72,
        message = "Password must contain 8 to 72 characters"
    )
    private String password;

    @NotBlank(message = "Confirm password is required")
    @Size(max = 72)
    private String confirmPassword;

    public SignupRequest() {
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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getActivationCode() {
        return activationCode;
    }

    public void setActivationCode(String activationCode) {
        this.activationCode = activationCode;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getConfirmPassword() {
        return confirmPassword;
    }

    public void setConfirmPassword(String confirmPassword) {
        this.confirmPassword = confirmPassword;
    }
}
