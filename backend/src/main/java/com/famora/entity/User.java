package com.famora.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users", indexes = {
    @Index(name = "idx_users_email", columnList = "email"),
    @Index(name = "idx_users_verification_token", columnList = "verification_token"),
    @Index(name = "idx_users_reset_token", columnList = "reset_token")
})
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "phone_number", length = 30)
    private String phoneNumber;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(nullable = false, length = 10)
    private String currency = "INR";

    @Column(name = "preferred_language", nullable = false, length = 16)
    private String preferredLanguage = "en";

    @Column(name = "theme_preference", nullable = false, length = 16)
    private String themePreference = "dark";

    @Column(nullable = false, length = 20)
    private String role = "MEMBER"; // ADMIN, MEMBER

    @Column(name = "auth_provider", nullable = false, length = 20)
    private String authProvider = "LOCAL"; // LOCAL, GOOGLE

    @Column(name = "email_verified", nullable = false)
    private Boolean emailVerified = false;

    @Column(name = "verification_token", length = 128)
    private String verificationToken;

    @Column(name = "verification_token_expiry")
    private LocalDateTime verificationTokenExpiry;

    @Column(name = "reset_token", length = 128)
    private String resetToken;

    @Column(name = "reset_token_expiry")
    private LocalDateTime resetTokenExpiry;

    @Column(name = "notification_budget_alerts", nullable = false)
    private Boolean notificationBudgetAlerts = true;

    @Column(name = "notification_bill_reminders", nullable = false)
    private Boolean notificationBillReminders = true;

    @Column(name = "notification_emi_reminders", nullable = false)
    private Boolean notificationEmiReminders = true;

    @Column(name = "notification_family_activity", nullable = false)
    private Boolean notificationFamilyActivity = true;

    @Column(name = "notification_savings_updates", nullable = false)
    private Boolean notificationSavingsUpdates = true;

    @Column(name = "privacy_hide_amounts", nullable = false)
    private Boolean privacyHideAmounts = false;

    @Column(nullable = false)
    private Boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getPreferredLanguage() { return preferredLanguage; }
    public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
    public String getThemePreference() { return themePreference; }
    public void setThemePreference(String themePreference) { this.themePreference = themePreference; }
    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }
    public String getAuthProvider() { return authProvider; }
    public void setAuthProvider(String authProvider) { this.authProvider = authProvider; }
    public Boolean getEmailVerified() { return emailVerified; }
    public void setEmailVerified(Boolean emailVerified) { this.emailVerified = emailVerified; }
    public String getVerificationToken() { return verificationToken; }
    public void setVerificationToken(String verificationToken) { this.verificationToken = verificationToken; }
    public LocalDateTime getVerificationTokenExpiry() { return verificationTokenExpiry; }
    public void setVerificationTokenExpiry(LocalDateTime verificationTokenExpiry) { this.verificationTokenExpiry = verificationTokenExpiry; }
    public String getResetToken() { return resetToken; }
    public void setResetToken(String resetToken) { this.resetToken = resetToken; }
    public LocalDateTime getResetTokenExpiry() { return resetTokenExpiry; }
    public void setResetTokenExpiry(LocalDateTime resetTokenExpiry) { this.resetTokenExpiry = resetTokenExpiry; }
    public Boolean getNotificationBudgetAlerts() { return notificationBudgetAlerts; }
    public void setNotificationBudgetAlerts(Boolean notificationBudgetAlerts) { this.notificationBudgetAlerts = notificationBudgetAlerts; }
    public Boolean getNotificationBillReminders() { return notificationBillReminders; }
    public void setNotificationBillReminders(Boolean notificationBillReminders) { this.notificationBillReminders = notificationBillReminders; }
    public Boolean getNotificationEmiReminders() { return notificationEmiReminders; }
    public void setNotificationEmiReminders(Boolean notificationEmiReminders) { this.notificationEmiReminders = notificationEmiReminders; }
    public Boolean getNotificationFamilyActivity() { return notificationFamilyActivity; }
    public void setNotificationFamilyActivity(Boolean notificationFamilyActivity) { this.notificationFamilyActivity = notificationFamilyActivity; }
    public Boolean getNotificationSavingsUpdates() { return notificationSavingsUpdates; }
    public void setNotificationSavingsUpdates(Boolean notificationSavingsUpdates) { this.notificationSavingsUpdates = notificationSavingsUpdates; }
    public Boolean getPrivacyHideAmounts() { return privacyHideAmounts; }
    public void setPrivacyHideAmounts(Boolean privacyHideAmounts) { this.privacyHideAmounts = privacyHideAmounts; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
