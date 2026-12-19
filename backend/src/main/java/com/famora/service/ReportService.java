package com.famora.service;

import com.famora.entity.Transaction;
import com.famora.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class ReportService {

    private final TransactionRepository transactionRepository;

    public ReportService(TransactionRepository transactionRepository) {
        this.transactionRepository = transactionRepository;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> generateReport(Long familyId, String period, LocalDate refDate) {
        LocalDate ref = refDate != null ? refDate : LocalDate.now();
        String p = period != null ? period.toUpperCase() : "MONTHLY";
        LocalDate start;
        LocalDate end;
        switch (p) {
            case "DAILY" -> { start = ref.minusDays(13); end = ref; }
            case "WEEKLY" -> { start = ref.with(DayOfWeek.MONDAY).minusWeeks(7); end = ref.with(DayOfWeek.SUNDAY); }
            case "YEARLY" -> { start = LocalDate.of(ref.getYear(), 1, 1); end = LocalDate.of(ref.getYear(), 12, 31); }
            default -> { start = ref.withDayOfMonth(1); end = ref.withDayOfMonth(ref.lengthOfMonth()); p = "MONTHLY"; }
        }

        List<Transaction> txs = transactionRepository.findByFamilyIdAndDateBetween(familyId, start, end);
        BigDecimal totalIncome = BigDecimal.ZERO;
        BigDecimal totalExpense = BigDecimal.ZERO;
        Map<String, BigDecimal> catTotals = new HashMap<>();
        Map<String, String> catColors = new HashMap<>();
        Map<String, BigDecimal> memberTotals = new HashMap<>();
        Map<String, BigDecimal[]> series = new TreeMap<>();

        for (Transaction t : txs) {
            boolean inc = "INCOME".equalsIgnoreCase(t.getType());
            if (inc) totalIncome = totalIncome.add(t.getAmount());
            else {
                totalExpense = totalExpense.add(t.getAmount());
                String cat = t.getCategory() != null ? t.getCategory().getName() : "Miscellaneous";
                String col = t.getCategory() != null ? t.getCategory().getColor() : "#10b981";
                catTotals.merge(cat, t.getAmount(), BigDecimal::add);
                catColors.putIfAbsent(cat, col);
                String mem = t.getFamilyMember() != null ? t.getFamilyMember().getDisplayName() : "Family";
                memberTotals.merge(mem, t.getAmount(), BigDecimal::add);
            }
            String key = "YEARLY".equals(p)
                    ? String.format("%02d-%s", t.getTransactionDate().getMonthValue(),
                        t.getTransactionDate().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH))
                    : t.getTransactionDate().toString();
            BigDecimal[] pair = series.computeIfAbsent(key, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            if (inc) pair[0] = pair[0].add(t.getAmount());
            else pair[1] = pair[1].add(t.getAmount());
        }

        BigDecimal finalExp = totalExpense;
        List<Map<String, Object>> categoryAnalysis = catTotals.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(e -> Map.<String, Object>of(
                        "name", e.getKey(),
                        "amount", e.getValue(),
                        "color", catColors.getOrDefault(e.getKey(), "#10b981"),
                        "percent", pct(e.getValue(), finalExp)
                )).toList();

        List<Map<String, Object>> memberAnalysis = memberTotals.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .map(e -> Map.<String, Object>of(
                        "name", e.getKey(),
                        "amount", e.getValue(),
                        "percent", pct(e.getValue(), finalExp)
                )).toList();

        List<Map<String, Object>> chartSeries = series.entrySet().stream()
                .map(e -> Map.<String, Object>of(
                        "label", e.getKey().replaceAll("^\\d{2}-", ""),
                        "income", e.getValue()[0],
                        "expense", e.getValue()[1],
                        "savings", e.getValue()[0].subtract(e.getValue()[1])
                )).toList();

        BigDecimal netSavings = totalIncome.subtract(totalExpense);
        Map<String, Object> report = new LinkedHashMap<>();
        report.put("period", p);
        report.put("startDate", start.toString());
        report.put("endDate", end.toString());
        report.put("totalIncome", totalIncome);
        report.put("totalExpense", totalExpense);
        report.put("netSavings", netSavings);
        report.put("savingsRate", totalIncome.compareTo(BigDecimal.ZERO) > 0 ? pct(netSavings.max(BigDecimal.ZERO), totalIncome) : 0.0);
        report.put("transactionCount", txs.size());
        report.put("categoryAnalysis", categoryAnalysis);
        report.put("memberAnalysis", memberAnalysis);
        report.put("series", chartSeries);
        report.put("transactions", txs.stream().map(t -> Map.<String, Object>of(
                "date", t.getTransactionDate().toString(),
                "title", t.getTitle(),
                "type", t.getType(),
                "category", t.getCategory() != null ? t.getCategory().getName() : "General",
                "member", t.getFamilyMember() != null ? t.getFamilyMember().getDisplayName() : "Family",
                "paymentMethod", t.getPaymentMethod(),
                "amount", t.getAmount()
        )).toList());
        return report;
    }

    private double pct(BigDecimal part, BigDecimal total) {
        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) return 0.0;
        return part.multiply(BigDecimal.valueOf(100)).divide(total, 1, RoundingMode.HALF_UP).doubleValue();
    }
}
