package com.famora.service;

import com.famora.entity.*;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.YearMonth;
import java.util.*;

@Service
public class AiAssistantService {

    private final FamilyRepository familyRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final LoanRepository loanRepository;
    private final BillRepository billRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${famora.ai.api-url:https://api.openai.com/v1/chat/completions}")
    private String apiUrl;

    @Value("${famora.ai.api-key:}")
    private String apiKey;

    @Value("${famora.ai.model:gpt-4o-mini}")
    private String model;

    public AiAssistantService(FamilyRepository familyRepository,
                              TransactionRepository transactionRepository,
                              BudgetRepository budgetRepository,
                              SavingsGoalRepository savingsGoalRepository,
                              LoanRepository loanRepository,
                              BillRepository billRepository,
                              SubscriptionRepository subscriptionRepository) {
        this.familyRepository = familyRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
        this.savingsGoalRepository = savingsGoalRepository;
        this.loanRepository = loanRepository;
        this.billRepository = billRepository;
        this.subscriptionRepository = subscriptionRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getInsights(Long familyId) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        String cur = family.getCurrency();
        YearMonth now = YearMonth.now();
        List<Transaction> all = transactionRepository.findByFamilyIdOrderByTransactionDateDescCreatedAtDesc(familyId);
        List<Transaction> curMonth = all.stream().filter(t -> YearMonth.from(t.getTransactionDate()).equals(now)).toList();

        BigDecimal income = sumType(curMonth, "INCOME");
        BigDecimal expense = sumType(curMonth, "EXPENSE");
        Map<String, BigDecimal> byCat = groupExpenses(curMonth);
        List<Map.Entry<String, BigDecimal>> sorted = byCat.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue())).toList();

        BigDecimal past3Sum = BigDecimal.ZERO;
        int months = 0;
        for (int i = 0; i < 3; i++) {
            YearMonth ym = now.minusMonths(i);
            BigDecimal mExp = all.stream()
                    .filter(t -> "EXPENSE".equalsIgnoreCase(t.getType()) && YearMonth.from(t.getTransactionDate()).equals(ym))
                    .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            if (mExp.compareTo(BigDecimal.ZERO) > 0) {
                past3Sum = past3Sum.add(mExp);
                months++;
            }
        }
        BigDecimal predictedExpense = months > 0
                ? past3Sum.divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP) : expense;
        BigDecimal projectedSavings = income.subtract(predictedExpense).max(BigDecimal.ZERO);

        List<Map<String, Object>> unusual = all.stream()
                .filter(t -> Boolean.TRUE.equals(t.getIsFlaggedUnusual()))
                .limit(5)
                .map(t -> Map.<String, Object>of(
                        "id", t.getId(), "title", t.getTitle(), "amount", t.getAmount(),
                        "category", t.getCategory() != null ? t.getCategory().getName() : "General",
                        "date", t.getTransactionDate().toString()
                )).toList();

        List<String> recommendations = new ArrayList<>();
        if (!sorted.isEmpty()) {
            var top = sorted.get(0);
            recommendations.add("Top category this month is " + top.getKey() + " (" + money(cur, top.getValue()) + "). Trimming 10% frees up " + money(cur, top.getValue().multiply(BigDecimal.valueOf(0.10))) + "/mo.");
        }
        BigDecimal dining = byCat.getOrDefault("Food & Dining", BigDecimal.ZERO);
        if (dining.compareTo(BigDecimal.valueOf(4000)) > 0) {
            recommendations.add("Food & Dining hit " + money(cur, dining) + ". Cooking 2 extra meals/week saves ~" + money(cur, dining.multiply(BigDecimal.valueOf(0.35))) + "/mo.");
        }
        List<Subscription> activeSubs = subscriptionRepository.findByFamilyIdOrderByNextBillingDateAsc(familyId).stream()
                .filter(s -> Boolean.TRUE.equals(s.getActive())).toList();
        if (!activeSubs.isEmpty()) {
            BigDecimal subSum = activeSubs.stream().map(Subscription::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            recommendations.add("You maintain " + activeSubs.size() + " active subscriptions (" + money(cur, subSum) + "/cycle). Audit low-usage plans to boost savings.");
        }
        recommendations.add("Estimated savings next month: " + money(cur, projectedSavings) + ". Automate a SIP or goal transfer right after salary credit.");

        BigDecimal refInc = income.compareTo(BigDecimal.ZERO) > 0 ? income : family.getMonthlyIncome();
        List<Map<String, Object>> suggestedBudgets = List.of(
                Map.of("label", "Needs (Housing, Groceries, Utilities, EMI)", "percent", 50, "amount", refInc.multiply(BigDecimal.valueOf(0.50)).setScale(0, RoundingMode.HALF_UP)),
                Map.of("label", "Wants (Dining, Shopping, Entertainment)", "percent", 30, "amount", refInc.multiply(BigDecimal.valueOf(0.30)).setScale(0, RoundingMode.HALF_UP)),
                Map.of("label", "Savings & Investments (Goals, SIP, Emergency)", "percent", 20, "amount", refInc.multiply(BigDecimal.valueOf(0.20)).setScale(0, RoundingMode.HALF_UP))
        );

        return Map.of(
                "mode", isLiveAiEnabled() ? "LIVE_LLM" : "SMART_LOCAL_FALLBACK",
                "predictedNextMonthExpense", predictedExpense,
                "projectedNextMonthSavings", projectedSavings,
                "currentMonthIncome", income,
                "currentMonthExpense", expense,
                "topCategories", sorted.stream().limit(5).map(e -> Map.of("name", e.getKey(), "amount", e.getValue())).toList(),
                "unusualTransactions", unusual,
                "recommendations", recommendations,
                "suggestedBudgets", suggestedBudgets,
                "suggestedQuestions", List.of(
                        "Where did we spend the most this month?",
                        "How much can we save next month?",
                        "Which category has the highest expenses?",
                        "Are there any unusual transactions?",
                        "Summarize our active loans and EMIs"
                )
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> ask(Long familyId, String question) {
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        String ctx = buildContext(family);
        if (isLiveAiEnabled()) {
            try {
                String ans = callLlm(ctx, question);
                if (ans != null && !ans.isBlank()) {
                    return Map.of("answer", ans, "mode", "LIVE_LLM", "model", model);
                }
            } catch (Exception ignored) {
                // Gracefully fallback to local family analytics engine
            }
        }
        return Map.of(
                "answer", answerLocally(family, question),
                "mode", "SMART_LOCAL_FALLBACK",
                "note", "Demo/Local AI Mode active using your authenticated family's real database records. Add AI_API_KEY in backend env for live LLM responses."
        );
    }

    private boolean isLiveAiEnabled() {
        return apiKey != null && !apiKey.isBlank() && apiUrl != null && !apiUrl.isBlank();
    }

    private String callLlm(String context, String question) throws Exception {
        Map<String, Object> body = Map.of(
                "model", model,
                "messages", List.of(
                        Map.of("role", "system", "content", "You are FAMORA AI, a concise fintech advisor. Strictly use only this family's data:\n" + context),
                        Map.of("role", "user", "content", question)
                ),
                "temperature", 0.35, "max_tokens", 450
        );
        HttpRequest req = HttpRequest.newBuilder().uri(URI.create(apiUrl)).timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/json").header("Authorization", "Bearer " + apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body))).build();
        HttpResponse<String> resp = HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() >= 200 && resp.statusCode() < 300) {
            JsonNode root = objectMapper.readTree(resp.body());
            return root.path("choices").path(0).path("message").path("content").asText();
        }
        return null;
    }

    private String buildContext(Family f) {
        YearMonth now = YearMonth.now();
        List<Transaction> mtx = transactionRepository.findByFamilyIdAndTransactionDateBetweenOrderByTransactionDateDescCreatedAtDesc(
                f.getId(), now.atDay(1), now.atEndOfMonth());
        return "Family=" + f.getName() + ", Currency=" + f.getCurrency()
                + ", MonthlyIncome=" + sumType(mtx, "INCOME")
                + ", MonthlyExpense=" + sumType(mtx, "EXPENSE")
                + ", Categories=" + groupExpenses(mtx);
    }

    private String answerLocally(Family family, String raw) {
        String q = raw != null ? raw.toLowerCase() : "";
        String cur = family.getCurrency();
        Long fid = family.getId();
        YearMonth now = YearMonth.now();
        List<Transaction> all = transactionRepository.findByFamilyIdOrderByTransactionDateDescCreatedAtDesc(fid);
        List<Transaction> mtx = all.stream().filter(t -> YearMonth.from(t.getTransactionDate()).equals(now)).toList();
        BigDecimal inc = sumType(mtx, "INCOME");
        BigDecimal exp = sumType(mtx, "EXPENSE");
        Map<String, BigDecimal> byCat = groupExpenses(mtx);
        List<Map.Entry<String, BigDecimal>> sorted = byCat.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue())).toList();

        if (q.contains("most") || q.contains("highest") || q.contains("where") || q.contains("category")) {
            if (sorted.isEmpty()) return "No expenses recorded for this month yet. Add transactions to see AI category insights.";
            StringBuilder sb = new StringBuilder("Top spending categories for **" + family.getName() + "** this month:\n\n");
            for (int i = 0; i < Math.min(4, sorted.size()); i++) {
                var e = sorted.get(i);
                double share = exp.compareTo(BigDecimal.ZERO) > 0 ? e.getValue().doubleValue() * 100.0 / exp.doubleValue() : 0;
                sb.append(String.format("%d. **%s** — %s (%.1f%%)\n", i + 1, e.getKey(), money(cur, e.getValue()), share));
            }
            return sb.append("\nCutting 15% from **").append(sorted.get(0).getKey()).append("** saves **")
                    .append(money(cur, sorted.get(0).getValue().multiply(BigDecimal.valueOf(0.15)))).append("/month**.").toString();
        }
        if (q.contains("save") || q.contains("next month") || q.contains("predict")) {
            Map<String, Object> snap = getInsights(fid);
            return String.format("Forecast for next month:\n\n• **Predicted Expenses:** %s\n• **Expected Income:** %s\n• **Potential Savings:** %s\n\nRouting half of this surplus into your Emergency Fund accelerates your safety cushion!",
                    money(cur, (BigDecimal) snap.get("predictedNextMonthExpense")),
                    money(cur, inc), money(cur, (BigDecimal) snap.get("projectedNextMonthSavings")));
        }
        if (q.contains("unusual") || q.contains("anomal") || q.contains("unnecessary")) {
            List<Transaction> flagged = all.stream().filter(t -> Boolean.TRUE.equals(t.getIsFlaggedUnusual())).limit(5).toList();
            if (flagged.isEmpty()) return "No unusual spending spikes detected recently — your family's cash flow looks healthy!";
            StringBuilder sb = new StringBuilder("Flagged **" + flagged.size() + " unusual transaction(s)**:\n\n");
            for (Transaction t : flagged) {
                sb.append(String.format("• **%s** — %s on %s\n", t.getTitle(), money(cur, t.getAmount()), t.getTransactionDate()));
            }
            return sb.toString();
        }
        if (q.contains("loan") || q.contains("emi") || q.contains("debt")) {
            List<Loan> active = loanRepository.findByFamilyIdAndStatus(fid, "ACTIVE");
            BigDecimal debt = active.stream().map(Loan::getRemainingBalance).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal emi = active.stream().map(Loan::getMonthlyEmi).reduce(BigDecimal.ZERO, BigDecimal::add);
            return String.format("Active Loans for **%s**: **%d**\n• **Total Remaining Balance:** %s\n• **Monthly EMI Load:** %s",
                    family.getName(), active.size(), money(cur, debt), money(cur, emi));
        }
        return String.format("Monthly pulse for **%s**:\n\n• **Income:** %s\n• **Expenses:** %s\n• **Net Surplus:** %s\n• **Top Category:** %s",
                family.getName(), money(cur, inc), money(cur, exp), money(cur, inc.subtract(exp)),
                sorted.isEmpty() ? "N/A" : sorted.get(0).getKey() + " (" + money(cur, sorted.get(0).getValue()) + ")");
    }

    private BigDecimal sumType(List<Transaction> list, String type) {
        return list.stream().filter(t -> type.equalsIgnoreCase(t.getType()))
                .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private Map<String, BigDecimal> groupExpenses(List<Transaction> list) {
        Map<String, BigDecimal> map = new HashMap<>();
        for (Transaction t : list) {
            if ("EXPENSE".equalsIgnoreCase(t.getType())) {
                map.merge(t.getCategory() != null ? t.getCategory().getName() : "Miscellaneous", t.getAmount(), BigDecimal::add);
            }
        }
        return map;
    }

    private String money(String currency, BigDecimal val) {
        String sym = switch (currency == null ? "INR" : currency.toUpperCase()) {
            case "USD" -> "$"; case "EUR" -> "€"; case "GBP" -> "£"; default -> "₹";
        };
        return sym + String.format("%,.0f", val == null ? 0.0 : val.doubleValue());
    }
}
