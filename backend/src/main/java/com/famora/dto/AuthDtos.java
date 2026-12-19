package com.famora.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public class AuthDtos {

    public static class RegisterRequest {
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 120)
        private String fullName;

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        private String email;

        private String phoneNumber;

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
        private String password;

        @NotBlank(message = "Please confirm your password")
        private String confirmPassword;

        private String familyName;
        private String currency = "INR";
        private String preferredLanguage = "en";
        private String inviteCode;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPhoneNumber() { return phoneNumber; }
        public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getConfirmPassword() { return confirmPassword; }
        public void setConfirmPassword(String confirmPassword) { this.confirmPassword = confirmPassword; }
        public String getFamilyName() { return familyName; }
        public void setFamilyName(String familyName) { this.familyName = familyName; }
        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }
        public String getPreferredLanguage() { return preferredLanguage; }
        public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
        public String getInviteCode() { return inviteCode; }
        public void setInviteCode(String inviteCode) { this.inviteCode = inviteCode; }
    }

    public static class LoginRequest {
        @NotBlank @Email private String email;
        @NotBlank private String password;
        private boolean rememberMe;

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public boolean isRememberMe() { return rememberMe; }
        public void setRememberMe(boolean rememberMe) { this.rememberMe = rememberMe; }
    }

    public static class ForgotPasswordRequest {
        @NotBlank @Email private String email;
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
    }

    public static class ResetPasswordRequest {
        @NotBlank private String token;
        @NotBlank @Size(min = 8, max = 100) private String newPassword;
        public String getToken() { return token; }
        public void setToken(String token) { this.token = token; }
        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
    }

    public static class VerifyEmailRequest {
        @NotBlank private String token;
        public String getToken() { return token; }
        public void setToken(String token) { this.token = token; }
    }

    public static class ChangePasswordRequest {
        @NotBlank private String currentPassword;
        @NotBlank @Size(min = 8, max = 100) private String newPassword;
        public String getCurrentPassword() { return currentPassword; }
        public void setCurrentPassword(String currentPassword) { this.currentPassword = currentPassword; }
        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
    }

    public static class UpdateProfileRequest {
        private String fullName;
        private String phoneNumber;
        private String currency;
        private String preferredLanguage;
        private String themePreference;
        private Boolean notificationBudgetAlerts;
        private Boolean notificationBillReminders;
        private Boolean notificationEmiReminders;
        private Boolean notificationFamilyActivity;
        private Boolean notificationSavingsUpdates;
        private Boolean privacyHideAmounts;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getPhoneNumber() { return phoneNumber; }
        public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }
        public String getPreferredLanguage() { return preferredLanguage; }
        public void setPreferredLanguage(String preferredLanguage) { this.preferredLanguage = preferredLanguage; }
        public String getThemePreference() { return themePreference; }
        public void setThemePreference(String themePreference) { this.themePreference = themePreference; }
        public Boolean getNotificationBudgetAlerts() { return notificationBudgetAlerts; }
        public void setNotificationBudgetAlerts(Boolean v) { this.notificationBudgetAlerts = v; }
        public Boolean getNotificationBillReminders() { return notificationBillReminders; }
        public void setNotificationBillReminders(Boolean v) { this.notificationBillReminders = v; }
        public Boolean getNotificationEmiReminders() { return notificationEmiReminders; }
        public void setNotificationEmiReminders(Boolean v) { this.notificationEmiReminders = v; }
        public Boolean getNotificationFamilyActivity() { return notificationFamilyActivity; }
        public void setNotificationFamilyActivity(Boolean v) { this.notificationFamilyActivity = v; }
        public Boolean getNotificationSavingsUpdates() { return notificationSavingsUpdates; }
        public void setNotificationSavingsUpdates(Boolean v) { this.notificationSavingsUpdates = v; }
        public Boolean getPrivacyHideAmounts() { return privacyHideAmounts; }
        public void setPrivacyHideAmounts(Boolean v) { this.privacyHideAmounts = v; }
    }

    public static class OnboardingRequest {
        private String familyName;
        private String currency;
        private BigDecimal monthlyIncome;
        private BigDecimal monthlyBudget;
        private List<OnboardingMember> members;
        private List<Long> selectedCategoryIds;
        private List<OnboardingGoal> goals;
        private Integer step;
        private Boolean completed;

        public static class OnboardingMember {
            public String displayName;
            public String email;
            public String relationLabel;
            public BigDecimal monthlyAllowance;
        }
        public static class OnboardingGoal {
            public String name;
            public String category;
            public BigDecimal targetAmount;
            public BigDecimal currentAmount;
            public String targetDate;
        }

        public String getFamilyName() { return familyName; }
        public void setFamilyName(String familyName) { this.familyName = familyName; }
        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }
        public BigDecimal getMonthlyIncome() { return monthlyIncome; }
        public void setMonthlyIncome(BigDecimal monthlyIncome) { this.monthlyIncome = monthlyIncome; }
        public BigDecimal getMonthlyBudget() { return monthlyBudget; }
        public void setMonthlyBudget(BigDecimal monthlyBudget) { this.monthlyBudget = monthlyBudget; }
        public List<OnboardingMember> getMembers() { return members; }
        public void setMembers(List<OnboardingMember> members) { this.members = members; }
        public List<Long> getSelectedCategoryIds() { return selectedCategoryIds; }
        public void setSelectedCategoryIds(List<Long> selectedCategoryIds) { this.selectedCategoryIds = selectedCategoryIds; }
        public List<OnboardingGoal> getGoals() { return goals; }
        public void setGoals(List<OnboardingGoal> goals) { this.goals = goals; }
        public Integer getStep() { return step; }
        public void setStep(Integer step) { this.step = step; }
        public Boolean getCompleted() { return completed; }
        public void setCompleted(Boolean completed) { this.completed = completed; }
    }

    public static class UserProfileDto {
        public Long id;
        public String fullName;
        public String email;
        public String phoneNumber;
        public String avatarUrl;
        public String currency;
        public String preferredLanguage;
        public String themePreference;
        public String role;
        public Boolean emailVerified;
        public Long familyId;
        public Long familyMemberId;
        public String familyName;
        public String familyInviteCode;
        public Boolean onboardingCompleted;
        public Integer onboardingStep;
        public BigDecimal familyMonthlyIncome;
        public BigDecimal familyMonthlyBudget;
        public Integer emergencyFundTargetMonths;
        public Boolean notificationBudgetAlerts;
        public Boolean notificationBillReminders;
        public Boolean notificationEmiReminders;
        public Boolean notificationFamilyActivity;
        public Boolean notificationSavingsUpdates;
        public Boolean privacyHideAmounts;
    }

    public static class AuthResponse {
        public String token;
        public UserProfileDto user;
        public String verificationTokenPreview;
        public String message;

        public AuthResponse(String token, UserProfileDto user) {
            this.token = token;
            this.user = user;
        }
    }
}
