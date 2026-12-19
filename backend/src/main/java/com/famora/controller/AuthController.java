package com.famora.controller;

import com.famora.dto.AuthDtos.*;
import com.famora.security.UserPrincipal;
import com.famora.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@Tag(name = "Authentication", description = "Registration, JWT login, email verification, password reset & profile")
public class AuthController {

    private final AuthService authService;

    @Value("${famora.oauth.google.client-id:}")
    private String googleClientId;

    @Value("${famora.auth.expose-dev-tokens:true}")
    private boolean exposeDevTokens;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new user and create or join a family")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest req) {
        AuthResponse resp = authService.register(req);
        if (!exposeDevTokens) {
            resp.verificationTokenPreview = null;
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(resp);
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate with email and password and receive a JWT")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(authService.login(req));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a password reset token")
    public ResponseEntity<Map<String, Object>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        String token = authService.requestPasswordReset(req);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("message", "If an account exists with that email, a password reset link has been prepared.");
        if (token != null && exposeDevTokens) {
            body.put("resetTokenPreview", token);
        }
        return ResponseEntity.ok(body);
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using a valid token")
    public ResponseEntity<Map<String, String>> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
        return ResponseEntity.ok(Map.of("message", "Password reset successfully. You can now sign in."));
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Verify user email using token")
    public ResponseEntity<Map<String, String>> verifyEmail(@Valid @RequestBody VerifyEmailRequest req) {
        authService.verifyEmail(req);
        return ResponseEntity.ok(Map.of("message", "Email verified successfully!"));
    }

    @GetMapping("/google-config")
    @Operation(summary = "Check Google OAuth integration readiness")
    public ResponseEntity<Map<String, Object>> googleConfig() {
        boolean configured = googleClientId != null && !googleClientId.isBlank();
        return ResponseEntity.ok(Map.of(
                "configured", configured,
                "message", configured ? "Google Sign-In enabled." : "Google OAuth integration-ready. Set GOOGLE_CLIENT_ID to enable."
        ));
    }

    @GetMapping("/me")
    @Operation(summary = "Get authenticated user profile and family context")
    public ResponseEntity<UserProfileDto> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.getProfile(principal.getId()));
    }

    @PutMapping("/profile")
    @Operation(summary = "Update personal profile and preferences")
    public ResponseEntity<UserProfileDto> updateProfile(@AuthenticationPrincipal UserPrincipal principal,
                                                        @RequestBody UpdateProfileRequest req) {
        return ResponseEntity.ok(authService.updateProfile(principal.getId(), req));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Change authenticated user password")
    public ResponseEntity<Map<String, String>> changePassword(@AuthenticationPrincipal UserPrincipal principal,
                                                              @Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(principal.getId(), req);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @PostMapping("/onboarding")
    @Operation(summary = "Save guided onboarding steps")
    public ResponseEntity<UserProfileDto> onboarding(@AuthenticationPrincipal UserPrincipal principal,
                                                     @RequestBody OnboardingRequest req) {
        return ResponseEntity.ok(authService.saveOnboarding(principal, req));
    }

    @DeleteMapping("/account")
    @Operation(summary = "Deactivate the authenticated user account")
    public ResponseEntity<Map<String, String>> deactivate(@AuthenticationPrincipal UserPrincipal principal) {
        authService.deactivateAccount(principal.getId());
        return ResponseEntity.ok(Map.of("message", "Account deactivated."));
    }
}
