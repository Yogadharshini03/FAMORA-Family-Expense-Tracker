-- =====================================================================
-- FAMORA — Smart Family Finance & Expense Management System
-- Normalized MySQL 8.0 Database Schema
-- Tagline: "One Family. One Budget. Complete Financial Control."
-- =====================================================================

CREATE DATABASE IF NOT EXISTS famora_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE famora_db;

-- 1. families
CREATE TABLE IF NOT EXISTS families (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    preferred_language VARCHAR(16) NOT NULL DEFAULT 'en',
    monthly_income DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    monthly_budget DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    emergency_fund_target_months INT NOT NULL DEFAULT 6,
    invite_code VARCHAR(32) NOT NULL UNIQUE,
    onboarding_completed TINYINT(1) NOT NULL DEFAULT 0,
    onboarding_step INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_families_invite_code (invite_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. users
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone_number VARCHAR(30) NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500) NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    preferred_language VARCHAR(16) NOT NULL DEFAULT 'en',
    theme_preference VARCHAR(16) NOT NULL DEFAULT 'dark',
    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER', -- ADMIN, MEMBER
    auth_provider VARCHAR(20) NOT NULL DEFAULT 'LOCAL', -- LOCAL, GOOGLE
    email_verified TINYINT(1) NOT NULL DEFAULT 0,
    verification_token VARCHAR(128) NULL,
    verification_token_expiry TIMESTAMP NULL,
    reset_token VARCHAR(128) NULL,
    reset_token_expiry TIMESTAMP NULL,
    notification_budget_alerts TINYINT(1) NOT NULL DEFAULT 1,
    notification_bill_reminders TINYINT(1) NOT NULL DEFAULT 1,
    notification_emi_reminders TINYINT(1) NOT NULL DEFAULT 1,
    notification_family_activity TINYINT(1) NOT NULL DEFAULT 1,
    notification_savings_updates TINYINT(1) NOT NULL DEFAULT 1,
    privacy_hide_amounts TINYINT(1) NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_verification_token (verification_token),
    INDEX idx_users_reset_token (reset_token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. family_members
CREATE TABLE IF NOT EXISTS family_members (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    user_id BIGINT NULL,
    display_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NULL,
    relation_label VARCHAR(50) NULL DEFAULT 'Member',
    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER', -- ADMIN, MEMBER
    monthly_allowance DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    avatar_color VARCHAR(20) NOT NULL DEFAULT '#10b981',
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, INVITED, INACTIVE
    joined_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fm_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_fm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_fm_family (family_id),
    INDEX idx_fm_user (user_id),
    UNIQUE KEY uk_fm_family_user (family_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. family_invitations
CREATE TABLE IF NOT EXISTS family_invitations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    invited_by_user_id BIGINT NOT NULL,
    email VARCHAR(160) NOT NULL,
    invited_name VARCHAR(120) NULL,
    relation_label VARCHAR(50) NULL DEFAULT 'Member',
    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER',
    token VARCHAR(128) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- PENDING, ACCEPTED, DECLINED, EXPIRED
    expires_at TIMESTAMP NOT NULL,
    responded_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fi_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_fi_inviter FOREIGN KEY (invited_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_fi_family (family_id),
    INDEX idx_fi_email (email),
    INDEX idx_fi_token (token)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. categories
CREATE TABLE IF NOT EXISTS categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NULL, -- NULL for global system default categories
    name VARCHAR(80) NOT NULL,
    type VARCHAR(16) NOT NULL, -- INCOME, EXPENSE
    icon VARCHAR(40) NOT NULL DEFAULT 'wallet',
    color VARCHAR(20) NOT NULL DEFAULT '#10b981',
    is_default TINYINT(1) NOT NULL DEFAULT 0,
    is_selected TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cat_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    INDEX idx_cat_family_type (family_id, type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. recurring_transactions
CREATE TABLE IF NOT EXISTS recurring_transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    category_id BIGINT NULL,
    family_member_id BIGINT NULL,
    title VARCHAR(160) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    type VARCHAR(16) NOT NULL, -- INCOME, EXPENSE
    payment_method VARCHAR(40) NOT NULL DEFAULT 'UPI',
    frequency VARCHAR(20) NOT NULL DEFAULT 'MONTHLY', -- DAILY, WEEKLY, MONTHLY, YEARLY
    next_run_date DATE NOT NULL,
    last_run_date DATE NULL,
    description VARCHAR(500) NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_rt_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_rt_cat FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    CONSTRAINT fk_rt_member FOREIGN KEY (family_member_id) REFERENCES family_members(id) ON DELETE SET NULL,
    INDEX idx_rt_family_next (family_id, next_run_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. transactions
CREATE TABLE IF NOT EXISTS transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    category_id BIGINT NULL,
    family_member_id BIGINT NULL,
    created_by_user_id BIGINT NULL,
    recurring_transaction_id BIGINT NULL,
    title VARCHAR(160) NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    type VARCHAR(16) NOT NULL, -- INCOME, EXPENSE
    transaction_date DATE NOT NULL,
    payment_method VARCHAR(40) NOT NULL DEFAULT 'UPI', -- UPI, CARD, CASH, BANK_TRANSFER, NET_BANKING, WALLET
    description VARCHAR(1000) NULL,
    receipt_url VARCHAR(500) NULL,
    receipt_file_name VARCHAR(255) NULL,
    is_shared TINYINT(1) NOT NULL DEFAULT 1,
    is_recurring TINYINT(1) NOT NULL DEFAULT 0,
    is_flagged_unusual TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_tx_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_tx_cat FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    CONSTRAINT fk_tx_member FOREIGN KEY (family_member_id) REFERENCES family_members(id) ON DELETE SET NULL,
    CONSTRAINT fk_tx_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_tx_recurring FOREIGN KEY (recurring_transaction_id) REFERENCES recurring_transactions(id) ON DELETE SET NULL,
    INDEX idx_tx_family_date (family_id, transaction_date),
    INDEX idx_tx_family_type (family_id, type),
    INDEX idx_tx_family_cat (family_id, category_id),
    INDEX idx_tx_family_member (family_id, family_member_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. budgets
CREATE TABLE IF NOT EXISTS budgets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    category_id BIGINT NULL, -- NULL for overall family budget
    name VARCHAR(120) NOT NULL,
    amount_limit DECIMAL(15, 2) NOT NULL,
    period_type VARCHAR(16) NOT NULL DEFAULT 'MONTHLY', -- WEEKLY, MONTHLY, YEARLY
    budget_month INT NOT NULL,
    budget_year INT NOT NULL,
    alert_threshold_percent INT NOT NULL DEFAULT 80,
    notes VARCHAR(400) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_bud_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_bud_cat FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_bud_family_period (family_id, budget_year, budget_month)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. savings_goals
CREATE TABLE IF NOT EXISTS savings_goals (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    name VARCHAR(140) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'General',
    icon VARCHAR(40) NOT NULL DEFAULT 'target',
    color VARCHAR(20) NOT NULL DEFAULT '#10b981',
    target_amount DECIMAL(15, 2) NOT NULL,
    current_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    target_date DATE NULL,
    monthly_contribution DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, COMPLETED, PAUSED
    notes VARCHAR(400) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sg_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    INDEX idx_sg_family (family_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. loans
CREATE TABLE IF NOT EXISTS loans (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    name VARCHAR(140) NOT NULL,
    lender VARCHAR(120) NULL,
    loan_type VARCHAR(40) NOT NULL DEFAULT 'PERSONAL', -- HOME, VEHICLE, EDUCATION, PERSONAL, GOLD, OTHER
    principal_amount DECIMAL(15, 2) NOT NULL,
    interest_rate DECIMAL(6, 3) NOT NULL,
    tenure_months INT NOT NULL,
    monthly_emi DECIMAL(15, 2) NOT NULL,
    remaining_balance DECIMAL(15, 2) NOT NULL,
    start_date DATE NOT NULL,
    due_day_of_month INT NOT NULL DEFAULT 5,
    next_due_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, PAID_OFF
    notes VARCHAR(400) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_loan_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    INDEX idx_loan_family (family_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. emi_payments
CREATE TABLE IF NOT EXISTS emi_payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    loan_id BIGINT NOT NULL,
    family_id BIGINT NOT NULL,
    payment_date DATE NOT NULL,
    amount_paid DECIMAL(15, 2) NOT NULL,
    principal_component DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    interest_component DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    remaining_after_payment DECIMAL(15, 2) NOT NULL,
    payment_method VARCHAR(40) NOT NULL DEFAULT 'BANK_TRANSFER',
    notes VARCHAR(300) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_emi_loan FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE CASCADE,
    CONSTRAINT fk_emi_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    INDEX idx_emi_loan (loan_id),
    INDEX idx_emi_family_date (family_id, payment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. bills
CREATE TABLE IF NOT EXISTS bills (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    category_id BIGINT NULL,
    name VARCHAR(140) NOT NULL,
    bill_type VARCHAR(40) NOT NULL DEFAULT 'UTILITY', -- ELECTRICITY, WATER, INTERNET, RENT, MOBILE, INSURANCE, GAS, OTHER
    provider VARCHAR(120) NULL,
    amount DECIMAL(15, 2) NOT NULL,
    due_date DATE NOT NULL,
    frequency VARCHAR(20) NOT NULL DEFAULT 'MONTHLY', -- MONTHLY, QUARTERLY, YEARLY, ONE_TIME
    auto_pay TINYINT(1) NOT NULL DEFAULT 0,
    reminder_days_before INT NOT NULL DEFAULT 3,
    status VARCHAR(20) NOT NULL DEFAULT 'UPCOMING', -- UPCOMING, PAID, OVERDUE
    last_paid_date DATE NULL,
    notes VARCHAR(300) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_bill_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_bill_cat FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_bill_family_due (family_id, due_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    name VARCHAR(140) NOT NULL,
    provider VARCHAR(120) NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'OTT', -- OTT, MUSIC, CLOUD, FITNESS, NEWS, SOFTWARE, OTHER
    amount DECIMAL(15, 2) NOT NULL,
    billing_cycle VARCHAR(20) NOT NULL DEFAULT 'MONTHLY', -- MONTHLY, QUARTERLY, YEARLY
    next_billing_date DATE NOT NULL,
    payment_method VARCHAR(40) NOT NULL DEFAULT 'CARD',
    auto_renew TINYINT(1) NOT NULL DEFAULT 1,
    active TINYINT(1) NOT NULL DEFAULT 1,
    notes VARCHAR(300) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_sub_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    INDEX idx_sub_family_next (family_id, next_billing_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. notifications
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NOT NULL,
    user_id BIGINT NULL,
    type VARCHAR(40) NOT NULL, -- BUDGET_ALERT, UPCOMING_BILL, EMI_REMINDER, FAMILY_INVITE, NEW_TRANSACTION, SAVINGS_PROGRESS, AI_INSIGHT, SYSTEM
    title VARCHAR(160) NOT NULL,
    message VARCHAR(600) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'INFO', -- INFO, SUCCESS, WARNING, DANGER
    action_url VARCHAR(255) NULL,
    is_read TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_family_read (family_id, is_read),
    INDEX idx_notif_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. audit_logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    family_id BIGINT NULL,
    user_id BIGINT NULL,
    user_name VARCHAR(120) NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id BIGINT NULL,
    details VARCHAR(1000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_family FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_family_created (family_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default global categories seed (idempotent insert)
INSERT INTO categories (family_id, name, type, icon, color, is_default, is_selected)
SELECT NULL, v.name, v.type, v.icon, v.color, 1, 1
FROM (
    SELECT 'Salary' AS name, 'INCOME' AS type, 'briefcase' AS icon, '#10b981' AS color
    UNION ALL SELECT 'Business', 'INCOME', 'building-2', '#14b8a6'
    UNION ALL SELECT 'Freelance', 'INCOME', 'laptop', '#06b6d4'
    UNION ALL SELECT 'Investments', 'INCOME', 'trending-up', '#22c55e'
    UNION ALL SELECT 'Rental Income', 'INCOME', 'home', '#84cc16'
    UNION ALL SELECT 'Bonus & Gifts', 'INCOME', 'gift', '#a855f7'
    UNION ALL SELECT 'Groceries', 'EXPENSE', 'shopping-cart', '#10b981'
    UNION ALL SELECT 'Housing & Rent', 'EXPENSE', 'home', '#6366f1'
    UNION ALL SELECT 'Utilities', 'EXPENSE', 'zap', '#f59e0b'
    UNION ALL SELECT 'Food & Dining', 'EXPENSE', 'utensils', '#ef4444'
    UNION ALL SELECT 'Transport & Fuel', 'EXPENSE', 'car', '#3b82f6'
    UNION ALL SELECT 'Healthcare', 'EXPENSE', 'heart-pulse', '#ec4899'
    UNION ALL SELECT 'Education', 'EXPENSE', 'graduation-cap', '#8b5cf6'
    UNION ALL SELECT 'Entertainment', 'EXPENSE', 'film', '#f97316'
    UNION ALL SELECT 'Shopping', 'EXPENSE', 'shopping-bag', '#d946ef'
    UNION ALL SELECT 'Insurance', 'EXPENSE', 'shield-check', '#0ea5e9'
    UNION ALL SELECT 'Travel', 'EXPENSE', 'plane', '#14b8a6'
    UNION ALL SELECT 'Loan & EMI', 'EXPENSE', 'landmark', '#dc2626'
    UNION ALL SELECT 'Subscriptions', 'EXPENSE', 'repeat', '#7c3aed'
    UNION ALL SELECT 'Personal Care', 'EXPENSE', 'sparkles', '#f43f5e'
    UNION ALL SELECT 'Investments & SIP', 'EXPENSE', 'piggy-bank', '#22c55e'
    UNION ALL SELECT 'Miscellaneous', 'EXPENSE', 'more-horizontal', '#64748b'
) v
WHERE NOT EXISTS (
    SELECT 1 FROM categories c WHERE c.family_id IS NULL AND c.name = v.name AND c.type = v.type
);
