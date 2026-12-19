package com.famora.config;

import com.famora.entity.*;
import com.famora.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Component
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final LoanRepository loanRepository;
    private final EmiPaymentRepository emiPaymentRepository;
    private final BillRepository billRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final NotificationRepository notificationRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${famora.seed.demo:true}")
    private boolean seedDemo;

    public DataInitializer(CategoryRepository categoryRepository,
                           UserRepository userRepository,
                           FamilyRepository familyRepository,
                           FamilyMemberRepository familyMemberRepository,
                           TransactionRepository transactionRepository,
                           BudgetRepository budgetRepository,
                           SavingsGoalRepository savingsGoalRepository,
                           LoanRepository loanRepository,
                           EmiPaymentRepository emiPaymentRepository,
                           BillRepository billRepository,
                           SubscriptionRepository subscriptionRepository,
                           RecurringTransactionRepository recurringRepository,
                           NotificationRepository notificationRepository,
                           AuditLogRepository auditLogRepository,
                           PasswordEncoder passwordEncoder) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.familyRepository = familyRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.savingsGoalRepository = savingsGoalRepository;
        this.loanRepository = loanRepository;
        this.emiPaymentRepository = emiPaymentRepository;
        this.billRepository = billRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.recurringRepository = recurringRepository;
        this.notificationRepository = notificationRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        Map<String, Category> catMap = seedDefaultCategories();
        if (seedDemo && !userRepository.existsByEmailIgnoreCase("demo@famora.app")) {
            seedDemoFamily(catMap);
        }
    }

    private Map<String, Category> seedDefaultCategories() {
        List<Category> existing = categoryRepository.findByFamilyIsNullOrderByTypeAscNameAsc();
        Map<String, Category> map = new HashMap<>();
        for (Category c : existing) {
            map.put(c.getType() + ":" + c.getName(), c);
        }
        String[][] defaults = {
            {"Salary", "INCOME", "briefcase", "#10b981"},
            {"Business", "INCOME", "building-2", "#14b8a6"},
            {"Freelance", "INCOME", "laptop", "#06b6d4"},
            {"Investments", "INCOME", "trending-up", "#22c55e"},
            {"Rental Income", "INCOME", "home", "#84cc16"},
            {"Bonus & Gifts", "INCOME", "gift", "#a855f7"},
            {"Groceries", "EXPENSE", "shopping-cart", "#10b981"},
            {"Housing & Rent", "EXPENSE", "home", "#6366f1"},
            {"Utilities", "EXPENSE", "zap", "#f59e0b"},
            {"Food & Dining", "EXPENSE", "utensils", "#ef4444"},
            {"Transport & Fuel", "EXPENSE", "car", "#3b82f6"},
            {"Healthcare", "EXPENSE", "heart-pulse", "#ec4899"},
            {"Education", "EXPENSE", "graduation-cap", "#8b5cf6"},
            {"Entertainment", "EXPENSE", "film", "#f97316"},
            {"Shopping", "EXPENSE", "shopping-bag", "#d946ef"},
            {"Insurance", "EXPENSE", "shield-check", "#0ea5e9"},
            {"Travel", "EXPENSE", "plane", "#14b8a6"},
            {"Loan & EMI", "EXPENSE", "landmark", "#dc2626"},
            {"Subscriptions", "EXPENSE", "repeat", "#7c3aed"},
            {"Personal Care", "EXPENSE", "sparkles", "#f43f5e"},
            {"Investments & SIP", "EXPENSE", "piggy-bank", "#22c55e"},
            {"Miscellaneous", "EXPENSE", "more-horizontal", "#64748b"}
        };
        for (String[] d : defaults) {
            String key = d[1] + ":" + d[0];
            if (!map.containsKey(key)) {
                Category c = new Category();
                c.setName(d[0]);
                c.setType(d[1]);
                c.setIcon(d[2]);
                c.setColor(d[3]);
                c.setIsDefault(true);
                c.setIsSelected(true);
                map.put(key, categoryRepository.save(c));
            }
        }
        return map;
    }

    private void seedDemoFamily(Map<String, Category> cat) {
        Family fam = new Family();
        fam.setName("Sharma Family");
        fam.setCurrency("INR");
        fam.setPreferredLanguage("en");
        fam.setMonthlyIncome(new BigDecimal("185000.00"));
        fam.setMonthlyBudget(new BigDecimal("115000.00"));
        fam.setEmergencyFundTargetMonths(6);
        fam.setInviteCode("FAM-DEMO24");
        fam.setOnboardingCompleted(true);
        fam.setOnboardingStep(6);
        fam = familyRepository.save(fam);

        User admin = new User();
        admin.setFullName("Aarav Sharma");
        admin.setEmail("demo@famora.app");
        admin.setPhoneNumber("+91 98765 43210");
        admin.setPasswordHash(passwordEncoder.encode("Famora@123"));
        admin.setCurrency("INR");
        admin.setRole("ADMIN");
        admin.setEmailVerified(true);
        admin = userRepository.save(admin);

        User spouse = new User();
        spouse.setFullName("Priya Sharma");
        spouse.setEmail("priya@famora.app");
        spouse.setPhoneNumber("+91 98765 43211");
        spouse.setPasswordHash(passwordEncoder.encode("Famora@123"));
        spouse.setCurrency("INR");
        spouse.setRole("MEMBER");
        spouse.setEmailVerified(true);
        spouse = userRepository.save(spouse);

        FamilyMember mAarav = createMember(fam, admin, "Aarav Sharma", admin.getEmail(), "Father / Admin", "ADMIN", "25000", "#10b981");
        FamilyMember mPriya = createMember(fam, spouse, "Priya Sharma", spouse.getEmail(), "Mother", "MEMBER", "20000", "#8b5cf6");
        FamilyMember mRohan = createMember(fam, null, "Rohan Sharma", "rohan@famora.app", "Son", "MEMBER", "6000", "#06b6d4");
        FamilyMember mDadi = createMember(fam, null, "Meera Sharma", null, "Grandmother", "MEMBER", "8000", "#f59e0b");

        LocalDate today = LocalDate.now();
        // Seed 6 months of realistic Indian household transactions
        for (int m = 5; m >= 0; m--) {
            LocalDate base = today.minusMonths(m).withDayOfMonth(1);
            int maxDay = m == 0 ? Math.max(1, Math.min(today.getDayOfMonth(), 28)) : 28;
            addTx(fam, cat.get("INCOME:Salary"), mAarav, admin, "Aarav Monthly Salary", bd(115000), "INCOME", dayClamp(base, 1, maxDay), "BANK_TRANSFER", "Primary tech lead salary credit", true, true, false);
            addTx(fam, cat.get("INCOME:Salary"), mPriya, spouse, "Priya Monthly Salary", bd(58000), "INCOME", dayClamp(base, 2, maxDay), "BANK_TRANSFER", "UX Designer monthly salary", true, true, false);
            if (m % 2 == 0) {
                addTx(fam, cat.get("INCOME:Freelance"), mAarav, admin, "UI Advisory Consulting", bd(14000 + m * 1500), "INCOME", dayClamp(base, 12, maxDay), "UPI", "Weekend design system advisory", false, false, false);
            }
            if (m == 3) {
                addTx(fam, cat.get("INCOME:Investments"), mAarav, admin, "Mutual Fund Dividend", bd(8500), "INCOME", dayClamp(base, 18, maxDay), "BANK_TRANSFER", "Quarterly equity dividend", true, false, false);
            }

            addTx(fam, cat.get("EXPENSE:Housing & Rent"), mAarav, admin, "Home Maintenance & Society", bd(5500), "EXPENSE", dayClamp(base, 3, maxDay), "UPI", "Monthly apartment maintenance", true, true, false);
            addTx(fam, cat.get("EXPENSE:Loan & EMI"), mAarav, admin, "HDFC Home Loan EMI", bd(32400), "EXPENSE", dayClamp(base, 5, maxDay), "BANK_TRANSFER", "Auto-debit home loan EMI", true, true, false);
            addTx(fam, cat.get("EXPENSE:Groceries"), mPriya, spouse, "DMart Monthly Groceries", bd(11800 + (m * 450)), "EXPENSE", dayClamp(base, 6, maxDay), "CARD", "Household essentials and staples", true, false, false);
            addTx(fam, cat.get("EXPENSE:Utilities"), mAarav, admin, "Electricity & Water Bill", bd(3800 + (m == 0 ? 900 : m * 200)), "EXPENSE", dayClamp(base, 8, maxDay), "UPI", "BESCOM power and water supply", true, true, false);
            addTx(fam, cat.get("EXPENSE:Utilities"), mPriya, spouse, "Airtel Fiber Broadband", bd(1179), "EXPENSE", dayClamp(base, 9, maxDay), "UPI", "300 Mbps home Wi-Fi", true, true, false);
            addTx(fam, cat.get("EXPENSE:Education"), mPriya, spouse, "Rohan School Tuition & Bus", bd(12500), "EXPENSE", dayClamp(base, 10, maxDay), "NET_BANKING", "Quarterly-split school fees", true, true, false);
            addTx(fam, cat.get("EXPENSE:Transport & Fuel"), mAarav, admin, "HP Petrol & FASTag", bd(5200 + (m * 300)), "EXPENSE", dayClamp(base, 11, maxDay), "CARD", "Fuel and expressway tolls", true, false, false);
            addTx(fam, cat.get("EXPENSE:Investments & SIP"), mAarav, admin, "Nifty 50 Index Fund SIP", bd(15000), "EXPENSE", dayClamp(base, 14, maxDay), "BANK_TRANSFER", "Automated long-term wealth SIP", true, true, false);
            addTx(fam, cat.get("EXPENSE:Food & Dining"), mPriya, spouse, "Family Weekend Dinner", bd(2850 + (m * 180)), "EXPENSE", dayClamp(base, 15, maxDay), "UPI", "South Indian & North Indian dinner", true, false, false);
            addTx(fam, cat.get("EXPENSE:Groceries"), mDadi, admin, "Fresh Fruits & Vegetables", bd(4200), "EXPENSE", dayClamp(base, 16, maxDay), "CASH", "Weekly farmers market produce", true, false, false);
            addTx(fam, cat.get("EXPENSE:Healthcare"), mDadi, spouse, "Pharmacy & Health Check", bd(2400 + (m == 1 ? 3200 : 0)), "EXPENSE", dayClamp(base, 19, maxDay), "UPI", "Regular medicines & diagnostics", true, false, false);
            addTx(fam, cat.get("EXPENSE:Entertainment"), mRohan, admin, "Movies & Gaming Pass", bd(1650), "EXPENSE", dayClamp(base, 21, maxDay), "CARD", "Family movie outing", false, false, false);
            addTx(fam, cat.get("EXPENSE:Shopping"), mPriya, spouse, "Festive & Home Essentials", bd(m == 0 ? 11400 : 4800), "EXPENSE", dayClamp(base, 22, maxDay), "CARD", "Apparel & kitchenware", true, false, m == 0);
            addTx(fam, cat.get("EXPENSE:Subscriptions"), mAarav, admin, "OTT & Cloud Suite", bd(1499), "EXPENSE", dayClamp(base, 24, maxDay), "CARD", "Netflix, Prime & Google One", true, true, false);
            if (m == 0) {
                addTx(fam, cat.get("EXPENSE:Food & Dining"), mRohan, spouse, "Swiggy & Cafe Orders", bd(4650), "EXPENSE", dayClamp(base, Math.max(1, today.getDayOfMonth() - 1), maxDay), "UPI", "Multiple weekday food deliveries", false, false, true);
            }
        }

        // Budgets for current month
        int cm = today.getMonthValue();
        int cy = today.getYear();
        addBudget(fam, null, "Total Monthly Household Budget", bd(115000), "MONTHLY", cm, cy, 80, "Master household spending guardrail");
        addBudget(fam, cat.get("EXPENSE:Groceries"), "Groceries & Kitchen", bd(18000), "MONTHLY", cm, cy, 80, "Monthly staples + fresh produce");
        addBudget(fam, cat.get("EXPENSE:Food & Dining"), "Food & Dining Out", bd(6500), "MONTHLY", cm, cy, 75, "Keep takeout below 6.5k");
        addBudget(fam, cat.get("EXPENSE:Transport & Fuel"), "Transport & Fuel", bd(7500), "MONTHLY", cm, cy, 80, "Fuel + metro + FASTag");
        addBudget(fam, cat.get("EXPENSE:Shopping"), "Shopping & Lifestyle", bd(10000), "MONTHLY", cm, cy, 80, "Clothing & home upgrades");
        addBudget(fam, cat.get("EXPENSE:Utilities"), "Utilities & Internet", bd(7000), "MONTHLY", cm, cy, 85, "Power, water, gas, fiber");
        addBudget(fam, cat.get("EXPENSE:Entertainment"), "Family Entertainment", bd(4000), "MONTHLY", cm, cy, 80, "Movies & outings");
        addBudget(fam, cat.get("EXPENSE:Healthcare"), "Healthcare Buffer", bd(6000), "MONTHLY", cm, cy, 80, "Pharmacy & checkups");
        // Weekly budget
        addBudget(fam, cat.get("EXPENSE:Food & Dining"), "Weekly Dining Allowance", bd(1800), "WEEKLY", cm, cy, 80, "Weekend cafe cap");

        // Savings Goals
        addGoal(fam, "Emergency Fund (6 Months)", "Emergency", "shield-check", "#10b981", bd(600000), bd(415000), today.plusMonths(8), bd(25000), "ACTIVE", "Liquid FD + arbitrage fund cushion");
        addGoal(fam, "Family Goa & Kerala Vacation", "Travel", "plane", "#8b5cf6", bd(180000), bd(126000), today.plusMonths(5), bd(12000), "ACTIVE", "Winter holiday flights and resort");
        addGoal(fam, "Rohan Higher Education Fund", "Education", "graduation-cap", "#06b6d4", bd(1200000), bd(480000), today.plusYears(4), bd(15000), "ACTIVE", "Balanced advantage mutual fund");
        addGoal(fam, "EV Compact SUV Upgrade", "Vehicle", "car", "#f59e0b", bd(450000), bd(195000), today.plusMonths(14), bd(18000), "ACTIVE", "Down payment reserve");
        addGoal(fam, "Home Solar Rooftop Panel", "Home", "sun", "#22c55e", bd(160000), bd(160000), today.minusDays(5), bd(0), "COMPLETED", "Fully funded and installed!");

        // Loans & EMI Payments
        Loan homeLoan = addLoan(fam, "HDFC Home Loan", "HDFC Bank", "HOME", bd(3800000), bd(8.65), 240, bd(32400), bd(2985000), today.minusMonths(36), 5, nextMonthlyDate(today, 5));
        Loan carLoan = addLoan(fam, "Hyundai Creta Auto Loan", "ICICI Bank", "VEHICLE", bd(900000), bd(9.10), 60, bd(18725), bd(412000), today.minusMonths(28), 12, nextMonthlyDate(today, 12));
        for (int i = 3; i >= 1; i--) {
            addEmiPayment(homeLoan, fam, today.minusMonths(i).withDayOfMonth(5), bd(32400), bd(10800), bd(21600), bd(2985000 + (i - 1) * 10800), "BANK_TRANSFER", "Auto-debit EMI");
            addEmiPayment(carLoan, fam, today.minusMonths(i).withDayOfMonth(12), bd(18725), bd(15550), bd(3175), bd(412000 + (i - 1) * 15550), "BANK_TRANSFER", "Monthly auto loan EMI");
        }

        // Bills
        addBill(fam, cat.get("EXPENSE:Utilities"), "BESCOM Electricity Bill", "ELECTRICITY", "BESCOM", bd(4120), today.plusDays(4), "MONTHLY", false, 3, "UPCOMING", "Consumer ID: 88219044");
        addBill(fam, cat.get("EXPENSE:Utilities"), "Airtel Fiber Broadband", "INTERNET", "Airtel Xstream", bd(1179), today.plusDays(7), "MONTHLY", true, 3, "UPCOMING", "Auto-pay enabled on Visa");
        addBill(fam, cat.get("EXPENSE:Utilities"), "BWSSB Water Supply", "WATER", "BWSSB", bd(680), today.plusDays(11), "MONTHLY", false, 2, "UPCOMING", "Monthly meter charge");
        addBill(fam, cat.get("EXPENSE:Housing & Rent"), "Apartment Maintenance", "RENT", "Greenwood RWA", bd(5500), today.minusDays(2), "MONTHLY", false, 3, "OVERDUE", "Pending UPI transfer");
        addBill(fam, cat.get("EXPENSE:Insurance"), "Family Health Insurance", "INSURANCE", "Star Health", bd(24500), today.plusDays(19), "YEARLY", false, 7, "UPCOMING", "Annual floater renewal");
        addBill(fam, cat.get("EXPENSE:Utilities"), "Jio Family Postpaid", "MOBILE", "Reliance Jio", bd(999), today.minusDays(8), "MONTHLY", true, 2, "PAID", "Paid via UPI");

        // Subscriptions
        addSub(fam, "Netflix Family 4K", "Netflix", "OTT", bd(649), "MONTHLY", today.plusDays(9), "CARD", true);
        addSub(fam, "Amazon Prime", "Amazon", "OTT", bd(1499), "YEARLY", today.plusMonths(3), "CARD", true);
        addSub(fam, "Spotify Family", "Spotify", "MUSIC", bd(179), "MONTHLY", today.plusDays(14), "UPI", true);
        addSub(fam, "Google One 2TB", "Google", "CLOUD", bd(650), "MONTHLY", today.plusDays(21), "CARD", true);
        addSub(fam, "Cult.fit Family Pass", "Cult.fit", "FITNESS", bd(1850), "MONTHLY", today.plusDays(5), "CARD", true);

        // Recurring Transactions
        addRecurring(fam, cat.get("INCOME:Salary"), mAarav, "Aarav Monthly Salary", bd(115000), "INCOME", "BANK_TRANSFER", "MONTHLY", today.plusMonths(1).withDayOfMonth(1), "Primary household income");
        addRecurring(fam, cat.get("EXPENSE:Loan & EMI"), mAarav, "HDFC Home Loan EMI", bd(32400), "EXPENSE", "BANK_TRANSFER", "MONTHLY", nextMonthlyDate(today, 5), "Home loan scheduled debit");
        addRecurring(fam, cat.get("EXPENSE:Investments & SIP"), mAarav, "Nifty 50 Index SIP", bd(15000), "EXPENSE", "BANK_TRANSFER", "MONTHLY", nextMonthlyDate(today, 14), "Wealth building SIP");

        // Notifications
        addNotif(fam, admin, "BUDGET_ALERT", "Shopping budget crossed 100%", "Shopping & Lifestyle spend reached ₹11,400 against your ₹10,000 monthly budget.", "DANGER", "/budgets", false);
        addNotif(fam, admin, "BUDGET_ALERT", "Food & Dining nearing limit", "You've used 115% of your Food & Dining budget this month. Consider cooking at home this week.", "WARNING", "/budgets", false);
        addNotif(fam, admin, "UPCOMING_BILL", "Electricity bill due in 4 days", "BESCOM Electricity Bill of ₹4,120 is due shortly.", "WARNING", "/bills", false);
        addNotif(fam, admin, "EMI_REMINDER", "Home Loan EMI scheduled", "HDFC Home Loan EMI of ₹32,400 will be debited on the 5th.", "INFO", "/loans", false);
        addNotif(fam, admin, "SAVINGS_PROGRESS", "Goal Completed: Solar Rooftop!", "Congratulations! Your family reached 100% of the ₹1,60,000 Home Solar Rooftop Panel goal.", "SUCCESS", "/savings", true);
        addNotif(fam, admin, "AI_INSIGHT", "AI Savings Opportunity Found", "FAMORA AI spotted ₹4,650 in takeout orders this month. Redirecting 40% could save ₹22,320/year.", "INFO", "/ai-assistant", false);

        // Audit logs
        addAudit(fam, admin, "CREATE_TRANSACTION", "TRANSACTION", "Added HDFC Home Loan EMI (₹32,400)");
        addAudit(fam, spouse, "CREATE_TRANSACTION", "TRANSACTION", "Added DMart Monthly Groceries (₹11,800)");
        addAudit(fam, admin, "GOAL_COMPLETED", "SAVINGS_GOAL", "Completed Home Solar Rooftop Panel goal");
        addAudit(fam, spouse, "UPDATE_BUDGET", "BUDGET", "Updated Groceries & Kitchen limit to ₹18,000");
    }

    private BigDecimal bd(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP);
    }

    private LocalDate dayClamp(LocalDate firstOfMonth, int desiredDay, int maxDay) {
        return firstOfMonth.withDayOfMonth(Math.min(Math.max(1, desiredDay), Math.min(maxDay, firstOfMonth.lengthOfMonth())));
    }

    private LocalDate nextMonthlyDate(LocalDate ref, int day) {
        int clamped = Math.min(day, ref.lengthOfMonth());
        LocalDate candidate = ref.withDayOfMonth(clamped);
        return candidate.isBefore(ref) ? ref.plusMonths(1).withDayOfMonth(Math.min(day, ref.plusMonths(1).lengthOfMonth())) : candidate;
    }

    private FamilyMember createMember(Family f, User u, String name, String email, String rel, String role, String allowance, String color) {
        FamilyMember m = new FamilyMember();
        m.setFamily(f);
        m.setUser(u);
        m.setDisplayName(name);
        m.setEmail(email);
        m.setRelationLabel(rel);
        m.setRole(role);
        m.setMonthlyAllowance(new BigDecimal(allowance));
        m.setAvatarColor(color);
        m.setStatus("ACTIVE");
        return familyMemberRepository.save(m);
    }

    private void addTx(Family f, Category c, FamilyMember m, User creator, String title, BigDecimal amount, String type,
                       LocalDate date, String method, String desc, boolean shared, boolean recurring, boolean unusual) {
        Transaction t = new Transaction();
        t.setFamily(f);
        t.setCategory(c);
        t.setFamilyMember(m);
        t.setCreatedByUser(creator);
        t.setTitle(title);
        t.setAmount(amount);
        t.setType(type);
        t.setTransactionDate(date);
        t.setPaymentMethod(method);
        t.setDescription(desc);
        t.setIsShared(shared);
        t.setIsRecurring(recurring);
        t.setIsFlaggedUnusual(unusual);
        transactionRepository.save(t);
    }

    private void addBudget(Family f, Category c, String name, BigDecimal limit, String period, int month, int year, int threshold, String notes) {
        Budget b = new Budget();
        b.setFamily(f);
        b.setCategory(c);
        b.setName(name);
        b.setAmountLimit(limit);
        b.setPeriodType(period);
        b.setBudgetMonth(month);
        b.setBudgetYear(year);
        b.setAlertThresholdPercent(threshold);
        b.setNotes(notes);
        budgetRepository.save(b);
    }

    private void addGoal(Family f, String name, String cat, String icon, String color, BigDecimal target, BigDecimal current,
                         LocalDate date, BigDecimal monthly, String status, String notes) {
        SavingsGoal g = new SavingsGoal();
        g.setFamily(f);
        g.setName(name);
        g.setCategory(cat);
        g.setIcon(icon);
        g.setColor(color);
        g.setTargetAmount(target);
        g.setCurrentAmount(current);
        g.setTargetDate(date);
        g.setMonthlyContribution(monthly);
        g.setStatus(status);
        g.setNotes(notes);
        savingsGoalRepository.save(g);
    }

    private Loan addLoan(Family f, String name, String lender, String type, BigDecimal principal, BigDecimal rate,
                         int tenure, BigDecimal emi, BigDecimal remaining, LocalDate start, int dueDay, LocalDate nextDue) {
        Loan l = new Loan();
        l.setFamily(f);
        l.setName(name);
        l.setLender(lender);
        l.setLoanType(type);
        l.setPrincipalAmount(principal);
        l.setInterestRate(rate);
        l.setTenureMonths(tenure);
        l.setMonthlyEmi(emi);
        l.setRemainingBalance(remaining);
        l.setStartDate(start);
        l.setDueDayOfMonth(dueDay);
        l.setNextDueDate(nextDue);
        l.setStatus("ACTIVE");
        return loanRepository.save(l);
    }

    private void addEmiPayment(Loan loan, Family f, LocalDate date, BigDecimal paid, BigDecimal principal, BigDecimal interest,
                               BigDecimal remaining, String method, String notes) {
        EmiPayment p = new EmiPayment();
        p.setLoan(loan);
        p.setFamily(f);
        p.setPaymentDate(date);
        p.setAmountPaid(paid);
        p.setPrincipalComponent(principal);
        p.setInterestComponent(interest);
        p.setRemainingAfterPayment(remaining);
        p.setPaymentMethod(method);
        p.setNotes(notes);
        emiPaymentRepository.save(p);
    }

    private void addBill(Family f, Category c, String name, String type, String provider, BigDecimal amt, LocalDate due,
                         String freq, boolean autoPay, int remDays, String status, String notes) {
        Bill b = new Bill();
        b.setFamily(f);
        b.setCategory(c);
        b.setName(name);
        b.setBillType(type);
        b.setProvider(provider);
        b.setAmount(amt);
        b.setDueDate(due);
        b.setFrequency(freq);
        b.setAutoPay(autoPay);
        b.setReminderDaysBefore(remDays);
        b.setStatus(status);
        if ("PAID".equals(status)) b.setLastPaidDate(due);
        b.setNotes(notes);
        billRepository.save(b);
    }

    private void addSub(Family f, String name, String provider, String cat, BigDecimal amt, String cycle, LocalDate next, String method, boolean auto) {
        Subscription s = new Subscription();
        s.setFamily(f);
        s.setName(name);
        s.setProvider(provider);
        s.setCategory(cat);
        s.setAmount(amt);
        s.setBillingCycle(cycle);
        s.setNextBillingDate(next);
        s.setPaymentMethod(method);
        s.setAutoRenew(auto);
        s.setActive(true);
        subscriptionRepository.save(s);
    }

    private void addRecurring(Family f, Category c, FamilyMember m, String title, BigDecimal amt, String type, String method, String freq, LocalDate next, String desc) {
        RecurringTransaction rt = new RecurringTransaction();
        rt.setFamily(f);
        rt.setCategory(c);
        rt.setFamilyMember(m);
        rt.setTitle(title);
        rt.setAmount(amt);
        rt.setType(type);
        rt.setPaymentMethod(method);
        rt.setFrequency(freq);
        rt.setNextRunDate(next);
        rt.setDescription(desc);
        rt.setActive(true);
        recurringRepository.save(rt);
    }

    private void addNotif(Family f, User u, String type, String title, String msg, String severity, String url, boolean read) {
        Notification n = new Notification();
        n.setFamily(f);
        n.setUser(u);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(msg);
        n.setSeverity(severity);
        n.setActionUrl(url);
        n.setIsRead(read);
        notificationRepository.save(n);
    }

    private void addAudit(Family f, User u, String action, String entityType, String details) {
        AuditLog a = new AuditLog();
        a.setFamily(f);
        a.setUser(u);
        a.setUserName(u.getFullName());
        a.setAction(action);
        a.setEntityType(entityType);
        a.setDetails(details);
        auditLogRepository.save(a);
    }
}
