package com.famora.service;

import com.famora.entity.*;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class DashboardService {

    private final FamilyRepository familyRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetService budgetService;
    private final SavingsGoalRepository savingsGoalRepository;
    private final LoanRepository loanRepository;
    private final BillRepository billRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final AuditLogRepository auditLogRepository;
    private final TransactionService transactionService;

    public DashboardService(FamilyRepository familyRepository,
                            TransactionRepository transactionRepository,
                            BudgetService budgetService,
                            SavingsGoalRepository savingsGoalRepository,
                            LoanRepository loanRepository,
                            BillRepository billRepository,
                            SubscriptionRepository subscriptionRepository,
                            AuditLogRepository auditLogRepository,
                            TransactionService transactionService) {
        this.familyRepository = familyRepository;
        this.transactionRepository = transactionRepository;
        this.budgetService = budgetService;
        this.savingsGoalRepository = savingsGoalRepository;
        this.loanRepository = loanRepository;
        this.billRepository = billRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.auditLogRepository = auditLogRepository;
        this.transactionService = transactionService;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboard(Long familyId, Integer month, Integer year) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        LocalDate now = LocalDate.now();
        int m = month != null ? month : now.getMonthValue();
        int y = year != null ? year : now.getYear();
        YearMonth ym = YearMonth.of(y, m);
        LocalDate start = ym.atDay(1);
        LocalDate end = ym.atEndOfMonth();

        List<Transaction> allTx = transactionRepository.findAllByFamilyIdWithDetails(familyId);
        List<Transaction> monthTx = allTx.stream()
                .filter(t -> !t.getTransactionDate().isBefore(start) && !t.getTransactionDate().isAfter(end))
                .toList();

        BigDecimal allIncome = sumType(allTx, "INCOME");
        BigDecimal allExpense = sumType(allTx, "EXPENSE");
        BigDecimal monthlyIncome = sumType(monthTx, "INCOME");
        BigDecimal monthlyExpense = sumType(monthTx, "EXPENSE");
        BigDecimal availableBalance = monthlyIncome.subtract(monthlyExpense);
        BigDecimal totalFamilyBalance = allIncome.subtract(allExpense);

        List<SavingsGoal> goals = savingsGoalRepository.findByFamilyIdOrderByCreatedAtDesc(familyId);
        BigDecimal totalSavings = goals.stream().map(SavingsGoal::getCurrentAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Loan> activeLoans = loanRepository.findByFamilyIdAndStatus(familyId, "ACTIVE");
        BigDecimal totalDebt = activeLoans.stream().map(Loan::getRemainingBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal monthlyEmi = activeLoans.stream().map(Loan::getMonthlyEmi).reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal monthlyBudget = family.getMonthlyBudget() != null && family.getMonthlyBudget().compareTo(BigDecimal.ZERO) > 0
                ? family.getMonthlyBudget() : monthlyIncome.multiply(BigDecimal.valueOf(0.7));
        double budgetUtilization = monthlyBudget.compareTo(BigDecimal.ZERO) > 0
                ? monthlyExpense.multiply(BigDecimal.valueOf(100)).divide(monthlyBudget, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        // 6-month cashflow series
        List<Map<String, Object>> monthlyTrend = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth cur = ym.minusMonths(i);
            LocalDate cs = cur.atDay(1);
            LocalDate ce = cur.atEndOfMonth();
            BigDecimal inc = allTx.stream()
                    .filter(t -> "INCOME".equalsIgnoreCase(t.getType()) && !t.getTransactionDate().isBefore(cs) && !t.getTransactionDate().isAfter(ce))
                    .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal exp = allTx.stream()
                    .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && !t.getTransactionDate().isBefore(cs) && !t.getTransactionDate().isAfter(ce))
                    .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            monthlyTrend.add(Map.of(
                    "month", cur.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    "income", inc,
                    "expense", exp,
                    "savings", inc.subtract(exp)
            ));
        }

        // Category breakdown donut
        Map<String, BigDecimal> catTotals = new HashMap<>();
        Map<String, String> catColors = new HashMap<>();
        for (Transaction t : monthTx) {
            if ("EXPENSE".equalsIgnoreCase(t.getType())) {
                String name = t.getCategory() != null ? t.getCategory().getName() : "Miscellaneous";
                String color = t.getCategory() != null ? t.getCategory().getColor() : "#64748b";
                catTotals.merge(name, t.getAmount(), BigDecimal::add);
                catColors.putIfAbsent(name, color);
            }
        }
        List<Map<String, Object>> categoryBreakdown = catTotals.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(e -> Map.<String, Object>of(
                        "name", e.getKey(),
                        "value", e.getValue(),
                        "color", catColors.getOrDefault(e.getKey(), "#10b981"),
                        "percent", monthlyExpense.compareTo(BigDecimal.ZERO) > 0
                                ? e.getValue().multiply(BigDecimal.valueOf(100)).divide(monthlyExpense, 1, RoundingMode.HALF_UP).doubleValue()
                                : 0.0
                )).toList();

        // Spending heatmap (last 35 days)
        List<Map<String, Object>> heatmap = new ArrayList<>();
        for (int d = 34; d >= 0; d--) {
            LocalDate day = now.minusDays(d);
            BigDecimal amt = allTx.stream()
                    .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && day.equals(t.getTransactionDate()))
                    .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            heatmap.add(Map.of("date", day.toString(), "amount", amt));
        }

        // Financial health score (0-100)
        double savingsRate = monthlyIncome.compareTo(BigDecimal.ZERO) > 0
                ? availableBalance.max(BigDecimal.ZERO).multiply(BigDecimal.valueOf(100)).divide(monthlyIncome, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;
        double emiRatio = monthlyIncome.compareTo(BigDecimal.ZERO) > 0
                ? monthlyEmi.multiply(BigDecimal.valueOf(100)).divide(monthlyIncome, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;
        int score = (int) Math.round(Math.min(100, Math.max(15,
                40
                + Math.min(30, savingsRate * 0.9)
                + (budgetUtilization <= 85 ? 20 : (budgetUtilization <= 100 ? 10 : 0))
                + (emiRatio <= 30 ? 10 : (emiRatio <= 45 ? 5 : 0))
        )));

        String healthLabel = score >= 80 ? "Excellent" : (score >= 65 ? "Strong" : (score >= 45 ? "Fair" : "Needs Attention"));
        BigDecimal emergencyTarget = monthlyExpense.max(BigDecimal.valueOf(40000))
                .multiply(BigDecimal.valueOf(family.getEmergencyFundTargetMonths() != null ? family.getEmergencyFundTargetMonths() : 6));
        BigDecimal netWorth = totalFamilyBalance.add(totalSavings).subtract(totalDebt);

        List<Map<String, Object>> upcomingBills = billRepository.findByFamilyIdOrderByDueDateAsc(familyId).stream()
                .filter(b -> !"PAID".equalsIgnoreCase(b.getStatus()))
                .limit(5)
                .map(b -> Map.<String, Object>of(
                        "id", b.getId(),
                        "name", b.getName(),
                        "billType", b.getBillType(),
                        "amount", b.getAmount(),
                        "dueDate", b.getDueDate().toString(),
                        "status", b.getDueDate().isBefore(now) ? "OVERDUE" : b.getStatus(),
                        "autoPay", b.getAutoPay()
                )).toList();

        List<Map<String, Object>> goalSummaries = goals.stream().limit(4).map(g -> Map.<String, Object>of(
                "id", g.getId(),
                "name", g.getName(),
                "category", g.getCategory(),
                "color", g.getColor(),
                "targetAmount", g.getTargetAmount(),
                "currentAmount", g.getCurrentAmount(),
                "progressPercent", g.getTargetAmount().compareTo(BigDecimal.ZERO) > 0
                        ? Math.min(100.0, g.getCurrentAmount().multiply(BigDecimal.valueOf(100)).divide(g.getTargetAmount(), 1, RoundingMode.HALF_UP).doubleValue())
                        : 0.0,
                "status", g.getStatus()
        )).toList();

        List<Map<String, Object>> activityFeed = auditLogRepository.findTop30ByFamilyIdOrderByCreatedAtDesc(familyId).stream()
                .limit(8)
                .map(a -> Map.<String, Object>of(
                        "id", a.getId(),
                        "userName", a.getUserName() != null ? a.getUserName() : "Member",
                        "action", a.getAction(),
                        "details", a.getDetails() != null ? a.getDetails() : "",
                        "createdAt", a.getCreatedAt().toString()
                )).toList();

        BigDecimal monthlySubs = subscriptionRepository.findByFamilyIdOrderByNextBillingDateAsc(familyId).stream()
                .filter(s -> Boolean.TRUE.equals(s.getActive()))
                .map(s -> switch (s.getBillingCycle().toUpperCase()) {
                    case "YEARLY" -> s.getAmount().divide(BigDecimal.valueOf(12), 2, RoundingMode.HALF_UP);
                    case "QUARTERLY" -> s.getAmount().divide(BigDecimal.valueOf(3), 2, RoundingMode.HALF_UP);
                    default -> s.getAmount();
                }).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("currency", family.getCurrency());
        res.put("familyName", family.getName());
        res.put("totalFamilyBalance", totalFamilyBalance);
        res.put("monthlyIncome", monthlyIncome);
        res.put("monthlyExpenses", monthlyExpense);
        res.put("availableBalance", availableBalance);
        res.put("totalSavings", totalSavings);
        res.put("monthlyBudget", monthlyBudget);
        res.put("budgetUtilization", budgetUtilization);
        res.put("financialHealthScore", score);
        res.put("financialHealthLabel", healthLabel);
        res.put("savingsRate", savingsRate);
        res.put("netWorth", netWorth);
        res.put("totalAssets", totalFamilyBalance.add(totalSavings));
        res.put("totalDebt", totalDebt);
        res.put("monthlyEmi", monthlyEmi);
        res.put("monthlySubscriptions", monthlySubs);
        res.put("emergencyFundTarget", emergencyTarget);
        res.put("emergencyFundCurrent", totalSavings);
        res.put("monthlyTrend", monthlyTrend);
        res.put("categoryBreakdown", categoryBreakdown);
        res.put("budgets", budgetService.listForPeriod(familyId, y, m).stream().limit(6).toList());
        res.put("recentTransactions", allTx.stream().limit(7).map(transactionService::toDto).toList());
        res.put("upcomingBills", upcomingBills);
        res.put("savingsGoals", goalSummaries);
        res.put("activityFeed", activityFeed);
        res.put("spendingHeatmap", heatmap);
        return res;
    }

    private BigDecimal sumType(List<Transaction> list, String type) {
        return list.stream().filter(t -> type.equalsIgnoreCase(t.getType()))
                .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
