package com.famora.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class FinanceDtos {

    public static class CategoryDto {
        public Long id;
        public String name;
        public String type;
        public String icon;
        public String color;
        public Boolean isDefault;
        public Boolean isSelected;
    }

    public static class CategoryRequest {
        @NotBlank public String name;
        @NotBlank public String type;
        public String icon = "tag";
        public String color = "#10b981";
    }

    public static class TransactionRequest {
        @NotBlank(message = "Title is required")
        @Size(max = 160)
        public String title;

        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
        public BigDecimal amount;

        @NotBlank(message = "Type is required")
        @Pattern(regexp = "INCOME|EXPENSE", message = "Type must be INCOME or EXPENSE")
        public String type;

        public Long categoryId;
        public Long familyMemberId;

        @NotNull(message = "Date is required")
        public LocalDate transactionDate;

        public String paymentMethod = "UPI";
        public String description;
        public String receiptUrl;
        public String receiptFileName;
        public Boolean isShared = true;
        public Boolean isRecurring = false;
        public String recurringFrequency; // MONTHLY, WEEKLY, DAILY, YEARLY
    }

    public static class TransactionDto {
        public Long id;
        public String title;
        public BigDecimal amount;
        public String type;
        public Long categoryId;
        public String categoryName;
        public String categoryIcon;
        public String categoryColor;
        public Long familyMemberId;
        public String familyMemberName;
        public String familyMemberColor;
        public LocalDate transactionDate;
        public String paymentMethod;
        public String description;
        public String receiptUrl;
        public String receiptFileName;
        public Boolean isShared;
        public Boolean isRecurring;
        public Boolean isFlaggedUnusual;
        public LocalDateTime createdAt;
    }

    public static class BudgetRequest {
        public Long categoryId; // null = overall monthly budget
        @NotBlank public String name;
        @NotNull @DecimalMin("1.00") public BigDecimal amountLimit;
        public String periodType = "MONTHLY";
        public Integer budgetMonth;
        public Integer budgetYear;
        public Integer alertThresholdPercent = 80;
        public String notes;
    }

    public static class BudgetDto {
        public Long id;
        public Long categoryId;
        public String categoryName;
        public String categoryIcon;
        public String categoryColor;
        public String name;
        public BigDecimal amountLimit;
        public BigDecimal spentAmount;
        public BigDecimal remainingAmount;
        public Double utilizationPercent;
        public String status; // ON_TRACK, WARNING, EXCEEDED
        public String periodType;
        public Integer budgetMonth;
        public Integer budgetYear;
        public Integer alertThresholdPercent;
        public String notes;
    }

    public static class SavingsGoalRequest {
        @NotBlank public String name;
        public String category = "General";
        public String icon = "target";
        public String color = "#10b981";
        @NotNull @DecimalMin("1.00") public BigDecimal targetAmount;
        @DecimalMin("0.00") public BigDecimal currentAmount = BigDecimal.ZERO;
        public LocalDate targetDate;
        @DecimalMin("0.00") public BigDecimal monthlyContribution = BigDecimal.ZERO;
        public String notes;
    }

    public static class SavingsContributeRequest {
        @NotNull @DecimalMin("0.01") public BigDecimal amount;
        public String note;
    }

    public static class ContributeRequest {
        @NotNull @DecimalMin("0.01") public BigDecimal amount;
        public String note;
    }

    public static class SavingsGoalDto {
        public Long id;
        public String name;
        public String category;
        public String icon;
        public String color;
        public BigDecimal targetAmount;
        public BigDecimal currentAmount;
        public BigDecimal remainingAmount;
        public Double progressPercent;
        public LocalDate targetDate;
        public BigDecimal monthlyContribution;
        public String status;
        public String notes;
        public LocalDateTime createdAt;
    }

    public static class LoanRequest {
        @NotBlank public String name;
        public String lender;
        public String loanType = "PERSONAL";
        @NotNull @DecimalMin("1.00") public BigDecimal principalAmount;
        @NotNull @DecimalMin("0.00") @DecimalMax("60.00") public BigDecimal interestRate;
        @NotNull @Min(1) @Max(600) public Integer tenureMonths;
        public BigDecimal remainingBalance;
        public BigDecimal monthlyEmi;
        public LocalDate startDate;
        @Min(1) @Max(28) public Integer dueDayOfMonth = 5;
        public String notes;
    }

    public static class LoanDto {
        public Long id;
        public String name;
        public String lender;
        public String loanType;
        public BigDecimal principalAmount;
        public BigDecimal interestRate;
        public Integer tenureMonths;
        public BigDecimal monthlyEmi;
        public BigDecimal remainingBalance;
        public BigDecimal paidAmount;
        public Double paidPercent;
        public LocalDate startDate;
        public Integer dueDayOfMonth;
        public LocalDate nextDueDate;
        public String status;
        public String notes;
        public List<EmiPaymentDto> recentPayments;
    }

    public static class EmiPaymentRequest {
        @NotNull @DecimalMin("0.01") public BigDecimal amountPaid;
        public LocalDate paymentDate;
        public String paymentMethod = "BANK_TRANSFER";
        public String notes;
    }

    public static class EmiPaymentDto {
        public Long id;
        public Long loanId;
        public String loanName;
        public LocalDate paymentDate;
        public BigDecimal amountPaid;
        public BigDecimal principalComponent;
        public BigDecimal interestComponent;
        public BigDecimal remainingAfterPayment;
        public String paymentMethod;
        public String notes;
    }

    public static class BillRequest {
        @NotBlank public String name;
        public String billType = "UTILITY";
        public String provider;
        public Long categoryId;
        @NotNull @DecimalMin("0.01") public BigDecimal amount;
        @NotNull public LocalDate dueDate;
        public String frequency = "MONTHLY";
        public Boolean autoPay = false;
        public Integer reminderDaysBefore = 3;
        public String notes;
    }

    public static class BillDto {
        public Long id;
        public String name;
        public String billType;
        public String provider;
        public Long categoryId;
        public String categoryName;
        public BigDecimal amount;
        public LocalDate dueDate;
        public String frequency;
        public Boolean autoPay;
        public Integer reminderDaysBefore;
        public String status;
        public LocalDate lastPaidDate;
        public String notes;
    }

    public static class SubscriptionRequest {
        @NotBlank public String name;
        public String provider;
        public String category = "OTT";
        @NotNull @DecimalMin("0.01") public BigDecimal amount;
        public String billingCycle = "MONTHLY";
        @NotNull public LocalDate nextBillingDate;
        public String paymentMethod = "CARD";
        public Boolean autoRenew = true;
        public Boolean active = true;
        public String notes;
    }

    public static class SubscriptionDto {
        public Long id;
        public String name;
        public String provider;
        public String category;
        public BigDecimal amount;
        public BigDecimal monthlyEquivalent;
        public String billingCycle;
        public LocalDate nextBillingDate;
        public String paymentMethod;
        public Boolean autoRenew;
        public Boolean active;
        public String notes;
    }

    public static class FamilyMemberRequest {
        @NotBlank public String displayName;
        public String email;
        public String relationLabel = "Member";
        public String role = "MEMBER";
        public BigDecimal monthlyAllowance = BigDecimal.ZERO;
        public String avatarColor = "#10b981";
    }

    public static class InviteRequest {
        @NotBlank @Email public String email;
        public String invitedName;
        public String relationLabel = "Member";
        public String role = "MEMBER";
    }

    public static class InviteMemberRequest {
        @NotBlank @Email public String email;
        public String invitedName;
        public String relationLabel = "Member";
        public String role = "MEMBER";
    }

    public static class FamilyMemberDto {
        public Long id;
        public Long userId;
        public String displayName;
        public String email;
        public String relationLabel;
        public String role;
        public BigDecimal monthlyAllowance;
        public BigDecimal monthlyContribution;
        public BigDecimal sharedSpent;
        public String avatarColor;
        public String status;
        public BigDecimal monthlySpent;
        public BigDecimal monthlyContributed;
        public LocalDateTime joinedAt;
    }

    public static class FamilySettingsRequest {
        public String name;
        public String currency;
        public String preferredLanguage;
        public BigDecimal monthlyIncome;
        public BigDecimal monthlyBudget;
        public Integer emergencyFundTargetMonths;
    }

    public static class AiChatRequest {
        @NotBlank(message = "Please enter a question")
        public String question;
    }

    public static class AiChatResponse {
        public String answer;
        public String mode; // "OPENAI" or "LOCAL_SMART_ANALYTICS"
        public List<String> suggestions;
        public List<Map<String, Object>> highlights;
    }

    public static class NotificationDto {
        public Long id;
        public String type;
        public String title;
        public String message;
        public String severity;
        public String actionUrl;
        public Boolean isRead;
        public LocalDateTime createdAt;
    }

    public static class CalendarEventDto {
        public String id;
        public String title;
        public LocalDate date;
        public String type; // BILL, EMI, INCOME, SUBSCRIPTION, RECURRING
        public BigDecimal amount;
        public String status;
        public String color;
        public String subtitle;
    }

    public static class RecurringRequest {
        @NotBlank public String title;
        @NotNull @DecimalMin("0.01") public BigDecimal amount;
        @NotBlank public String type;
        public Long categoryId;
        public Long familyMemberId;
        public String paymentMethod = "UPI";
        public String frequency = "MONTHLY";
        @NotNull public LocalDate nextRunDate;
        public String description;
        public Boolean active = true;
    }

    public static class RecurringDto {
        public Long id;
        public String title;
        public BigDecimal amount;
        public String type;
        public Long categoryId;
        public String categoryName;
        public Long familyMemberId;
        public String familyMemberName;
        public String paymentMethod;
        public String frequency;
        public LocalDate nextRunDate;
        public LocalDate lastRunDate;
        public String description;
        public Boolean active;
    }
}
