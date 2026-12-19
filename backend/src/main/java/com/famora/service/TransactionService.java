package com.famora.service;

import com.famora.dto.FinanceDtos.*;
import com.famora.entity.*;
import com.famora.exception.BadRequestException;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.*;
import com.famora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class TransactionService {

    private static final Map<String, String> SMART_KEYWORDS = new LinkedHashMap<>();
    static {
        SMART_KEYWORDS.put("swiggy", "Food & Dining");
        SMART_KEYWORDS.put("zomato", "Food & Dining");
        SMART_KEYWORDS.put("restaurant", "Food & Dining");
        SMART_KEYWORDS.put("cafe", "Food & Dining");
        SMART_KEYWORDS.put("dinner", "Food & Dining");
        SMART_KEYWORDS.put("coffee", "Food & Dining");
        SMART_KEYWORDS.put("dmart", "Groceries");
        SMART_KEYWORDS.put("blinkit", "Groceries");
        SMART_KEYWORDS.put("zepto", "Groceries");
        SMART_KEYWORDS.put("bigbasket", "Groceries");
        SMART_KEYWORDS.put("grocery", "Groceries");
        SMART_KEYWORDS.put("vegetable", "Groceries");
        SMART_KEYWORDS.put("fruit", "Groceries");
        SMART_KEYWORDS.put("uber", "Transport & Fuel");
        SMART_KEYWORDS.put("ola", "Transport & Fuel");
        SMART_KEYWORDS.put("petrol", "Transport & Fuel");
        SMART_KEYWORDS.put("fuel", "Transport & Fuel");
        SMART_KEYWORDS.put("fastag", "Transport & Fuel");
        SMART_KEYWORDS.put("metro", "Transport & Fuel");
        SMART_KEYWORDS.put("bescom", "Utilities");
        SMART_KEYWORDS.put("electricity", "Utilities");
        SMART_KEYWORDS.put("water", "Utilities");
        SMART_KEYWORDS.put("airtel", "Utilities");
        SMART_KEYWORDS.put("broadband", "Utilities");
        SMART_KEYWORDS.put("jio", "Utilities");
        SMART_KEYWORDS.put("rent", "Housing & Rent");
        SMART_KEYWORDS.put("maintenance", "Housing & Rent");
        SMART_KEYWORDS.put("netflix", "Subscriptions");
        SMART_KEYWORDS.put("prime", "Subscriptions");
        SMART_KEYWORDS.put("spotify", "Subscriptions");
        SMART_KEYWORDS.put("hotstar", "Subscriptions");
        SMART_KEYWORDS.put("pharmacy", "Healthcare");
        SMART_KEYWORDS.put("hospital", "Healthcare");
        SMART_KEYWORDS.put("doctor", "Healthcare");
        SMART_KEYWORDS.put("medicine", "Healthcare");
        SMART_KEYWORDS.put("school", "Education");
        SMART_KEYWORDS.put("tuition", "Education");
        SMART_KEYWORDS.put("course", "Education");
        SMART_KEYWORDS.put("amazon", "Shopping");
        SMART_KEYWORDS.put("flipkart", "Shopping");
        SMART_KEYWORDS.put("myntra", "Shopping");
        SMART_KEYWORDS.put("flight", "Travel");
        SMART_KEYWORDS.put("hotel", "Travel");
        SMART_KEYWORDS.put("emi", "Loan & EMI");
        SMART_KEYWORDS.put("loan", "Loan & EMI");
        SMART_KEYWORDS.put("sip", "Investments & SIP");
        SMART_KEYWORDS.put("mutual fund", "Investments & SIP");
        SMART_KEYWORDS.put("insurance", "Insurance");
        SMART_KEYWORDS.put("salary", "Salary");
        SMART_KEYWORDS.put("freelance", "Freelance");
        SMART_KEYWORDS.put("dividend", "Investments");
        SMART_KEYWORDS.put("bonus", "Bonus & Gifts");
    }

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;
    private final FamilyMemberRepository familyMemberRepository;
    private final FamilyRepository familyRepository;
    private final BudgetRepository budgetRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public TransactionService(TransactionRepository transactionRepository,
                              CategoryRepository categoryRepository,
                              FamilyMemberRepository familyMemberRepository,
                              FamilyRepository familyRepository,
                              BudgetRepository budgetRepository,
                              RecurringTransactionRepository recurringRepository,
                              NotificationService notificationService,
                              AuditService auditService) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.familyMemberRepository = familyMemberRepository;
        this.familyRepository = familyRepository;
        this.budgetRepository = budgetRepository;
        this.recurringRepository = recurringRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<TransactionDto> listFiltered(Long familyId, String search, String type,
                                             Long categoryId, Long memberId, String paymentMethod,
                                             LocalDate startDate, LocalDate endDate) {
        List<Transaction> all = (startDate != null && endDate != null)
                ? transactionRepository.findByFamilyIdAndDateBetween(familyId, startDate, endDate)
                : transactionRepository.findAllByFamilyIdWithDetails(familyId);

        String q = search != null ? search.trim().toLowerCase() : "";
        return all.stream()
                .filter(t -> type == null || type.isBlank() || type.equalsIgnoreCase("ALL") || t.getType().equalsIgnoreCase(type))
                .filter(t -> categoryId == null || (t.getCategory() != null && t.getCategory().getId().equals(categoryId)))
                .filter(t -> memberId == null || (t.getFamilyMember() != null && t.getFamilyMember().getId().equals(memberId)))
                .filter(t -> paymentMethod == null || paymentMethod.isBlank() || paymentMethod.equalsIgnoreCase("ALL") || t.getPaymentMethod().equalsIgnoreCase(paymentMethod))
                .filter(t -> startDate == null || !t.getTransactionDate().isBefore(startDate))
                .filter(t -> endDate == null || !t.getTransactionDate().isAfter(endDate))
                .filter(t -> q.isEmpty()
                        || t.getTitle().toLowerCase().contains(q)
                        || (t.getDescription() != null && t.getDescription().toLowerCase().contains(q))
                        || (t.getCategory() != null && t.getCategory().getName().toLowerCase().contains(q))
                        || (t.getFamilyMember() != null && t.getFamilyMember().getDisplayName().toLowerCase().contains(q)))
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public TransactionDto create(UserPrincipal principal, TransactionRequest req) {
        Long familyId = principal.getFamilyId();
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));

        Transaction tx = new Transaction();
        tx.setFamily(family);
        tx.setTitle(req.title.trim());
        tx.setAmount(req.amount);
        tx.setType(req.type.toUpperCase());
        tx.setTransactionDate(req.transactionDate);
        tx.setPaymentMethod(req.paymentMethod != null ? req.paymentMethod.toUpperCase() : "UPI");
        tx.setDescription(req.description);
        tx.setReceiptUrl(req.receiptUrl);
        tx.setReceiptFileName(req.receiptFileName);
        tx.setIsShared(req.isShared != null ? req.isShared : true);
        tx.setIsRecurring(Boolean.TRUE.equals(req.isRecurring));

        if (req.categoryId != null) {
            tx.setCategory(categoryRepository.findAccessibleById(req.categoryId, familyId)
                    .orElseThrow(() -> new BadRequestException("Invalid category.")));
        }
        if (req.familyMemberId != null) {
            tx.setFamilyMember(familyMemberRepository.findByIdAndFamilyId(req.familyMemberId, familyId)
                    .orElseThrow(() -> new BadRequestException("Invalid family member.")));
        } else if (principal.getFamilyMemberId() != null) {
            familyMemberRepository.findByIdAndFamilyId(principal.getFamilyMemberId(), familyId)
                    .ifPresent(tx::setFamilyMember);
        }

        boolean unusual = false;
        if ("EXPENSE".equals(tx.getType()) && tx.getCategory() != null) {
            BigDecimal avg = transactionRepository.avgExpenseByCategory(familyId, tx.getCategory().getId());
            if (avg != null && avg.compareTo(BigDecimal.ZERO) > 0
                    && tx.getAmount().compareTo(avg.multiply(BigDecimal.valueOf(2.5))) > 0
                    && tx.getAmount().compareTo(BigDecimal.valueOf(1000)) > 0) {
                unusual = true;
            }
        }
        tx.setIsFlaggedUnusual(unusual);
        tx = transactionRepository.save(tx);

        if (Boolean.TRUE.equals(req.isRecurring)) {
            RecurringTransaction rt = new RecurringTransaction();
            rt.setFamily(family);
            rt.setCategory(tx.getCategory());
            rt.setFamilyMember(tx.getFamilyMember());
            rt.setTitle(tx.getTitle());
            rt.setAmount(tx.getAmount());
            rt.setType(tx.getType());
            rt.setPaymentMethod(tx.getPaymentMethod());
            String freq = req.recurringFrequency != null ? req.recurringFrequency.toUpperCase() : "MONTHLY";
            rt.setFrequency(freq);
            rt.setLastRunDate(tx.getTransactionDate());
            rt.setNextRunDate(nextDate(tx.getTransactionDate(), freq));
            rt.setDescription(tx.getDescription());
            rt.setActive(true);
            rt = recurringRepository.save(rt);
            tx.setRecurringTransaction(rt);
            tx = transactionRepository.save(tx);
        }

        if ("EXPENSE".equals(tx.getType())) {
            checkBudgetAlerts(familyId, tx);
            if (unusual) {
                notificationService.create(familyId, principal.getId(), "AI_INSIGHT",
                        "Unusual Expense Detected",
                        "'" + tx.getTitle() + "' is significantly above your average in " + tx.getCategory().getName() + ".",
                        "WARNING", "/transactions");
            }
        }
        notificationService.create(familyId, principal.getId(), "NEW_TRANSACTION",
                ("INCOME".equals(tx.getType()) ? "Income Added: " : "Expense Added: ") + tx.getTitle(),
                principal.getFullName() + " logged " + family.getCurrency() + " " + tx.getAmount(),
                "INCOME".equals(tx.getType()) ? "SUCCESS" : "INFO", "/transactions");
        auditService.log(familyId, principal.getId(), principal.getFullName(),
                "CREATE_" + tx.getType(), "TRANSACTION", tx.getId(),
                tx.getTitle() + " (" + family.getCurrency() + " " + tx.getAmount() + ")");
        return toDto(tx);
    }

    @Transactional
    public TransactionDto update(UserPrincipal principal, Long id, TransactionRequest req) {
        Long familyId = principal.getFamilyId();
        Transaction tx = transactionRepository.findByIdAndFamilyId(id, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found."));
        tx.setTitle(req.title.trim());
        tx.setAmount(req.amount);
        tx.setType(req.type.toUpperCase());
        tx.setTransactionDate(req.transactionDate);
        tx.setPaymentMethod(req.paymentMethod != null ? req.paymentMethod.toUpperCase() : "UPI");
        tx.setDescription(req.description);
        if (req.receiptUrl != null) tx.setReceiptUrl(req.receiptUrl);
        if (req.receiptFileName != null) tx.setReceiptFileName(req.receiptFileName);
        if (req.isShared != null) tx.setIsShared(req.isShared);
        tx.setCategory(req.categoryId != null
                ? categoryRepository.findAccessibleById(req.categoryId, familyId).orElseThrow(() -> new BadRequestException("Invalid category."))
                : null);
        if (req.familyMemberId != null) {
            tx.setFamilyMember(familyMemberRepository.findByIdAndFamilyId(req.familyMemberId, familyId)
                    .orElseThrow(() -> new BadRequestException("Invalid family member.")));
        }
        tx = transactionRepository.save(tx);
        auditService.log(familyId, principal.getId(), principal.getFullName(),
                "UPDATE_TRANSACTION", "TRANSACTION", tx.getId(), "Updated " + tx.getTitle());
        return toDto(tx);
    }

    @Transactional
    public void delete(UserPrincipal principal, Long id) {
        Long familyId = principal.getFamilyId();
        Transaction tx = transactionRepository.findByIdAndFamilyId(id, familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Transaction not found."));
        String title = tx.getTitle();
        transactionRepository.delete(tx);
        auditService.log(familyId, principal.getId(), principal.getFullName(),
                "DELETE_TRANSACTION", "TRANSACTION", id, "Deleted " + title);
    }

    @Transactional(readOnly = true)
    public CategoryDto suggestCategory(Long familyId, String title) {
        if (title == null || title.isBlank()) return null;
        String lower = title.toLowerCase();
        String match = null;
        for (Map.Entry<String, String> e : SMART_KEYWORDS.entrySet()) {
            if (lower.contains(e.getKey())) {
                match = e.getValue();
                break;
            }
        }
        if (match == null) return null;
        final String target = match;
        return categoryRepository.findAllForFamily(familyId).stream()
                .filter(c -> c.getName().equalsIgnoreCase(target))
                .findFirst()
                .map(c -> {
                    CategoryDto d = new CategoryDto();
                    d.id = c.getId();
                    d.name = c.getName();
                    d.type = c.getType();
                    d.icon = c.getIcon();
                    d.color = c.getColor();
                    d.isDefault = c.getIsDefault();
                    d.isSelected = c.getIsSelected();
                    return d;
                }).orElse(null);
    }

    private void checkBudgetAlerts(Long familyId, Transaction tx) {
        LocalDate d = tx.getTransactionDate();
        LocalDate start = d.withDayOfMonth(1);
        LocalDate end = d.withDayOfMonth(d.lengthOfMonth());
        for (Budget b : budgetRepository.findByFamilyIdAndMonthAndYear(familyId, d.getMonthValue(), d.getYear())) {
            if (b.getAmountLimit() == null || b.getAmountLimit().compareTo(BigDecimal.ZERO) <= 0) continue;
            BigDecimal spent;
            if (b.getCategory() == null) {
                spent = transactionRepository.sumByFamilyTypeAndDateBetween(familyId, "EXPENSE", start, end);
            } else if (tx.getCategory() != null && b.getCategory().getId().equals(tx.getCategory().getId())) {
                spent = transactionRepository.sumExpenseByFamilyCategoryAndDateBetween(familyId, b.getCategory().getId(), start, end);
            } else continue;
            double pct = spent.multiply(BigDecimal.valueOf(100)).divide(b.getAmountLimit(), 1, RoundingMode.HALF_UP).doubleValue();
            if (pct >= 100.0) {
                notificationService.create(familyId, null, "BUDGET_ALERT",
                        "Budget Exceeded: " + b.getName(),
                        String.format("Reached %.0f%% of your %s limit.", pct, b.getName()), "DANGER", "/budgets");
            } else if (pct >= b.getAlertThresholdPercent()) {
                notificationService.create(familyId, null, "BUDGET_ALERT",
                        "Budget Warning: " + b.getName(),
                        String.format("Utilized %.0f%% of your %s limit.", pct, b.getName()), "WARNING", "/budgets");
            }
        }
    }

    private LocalDate nextDate(LocalDate d, String freq) {
        return switch (freq.toUpperCase()) {
            case "DAILY" -> d.plusDays(1);
            case "WEEKLY" -> d.plusWeeks(1);
            case "YEARLY" -> d.plusYears(1);
            default -> d.plusMonths(1);
        };
    }

    public TransactionDto toDto(Transaction t) {
        TransactionDto dto = new TransactionDto();
        dto.id = t.getId();
        dto.title = t.getTitle();
        dto.amount = t.getAmount();
        dto.type = t.getType();
        if (t.getCategory() != null) {
            dto.categoryId = t.getCategory().getId();
            dto.categoryName = t.getCategory().getName();
            dto.categoryIcon = t.getCategory().getIcon();
            dto.categoryColor = t.getCategory().getColor();
        }
        if (t.getFamilyMember() != null) {
            dto.familyMemberId = t.getFamilyMember().getId();
            dto.familyMemberName = t.getFamilyMember().getDisplayName();
            dto.familyMemberColor = t.getFamilyMember().getAvatarColor();
        }
        dto.transactionDate = t.getTransactionDate();
        dto.paymentMethod = t.getPaymentMethod();
        dto.description = t.getDescription();
        dto.receiptUrl = t.getReceiptUrl();
        dto.receiptFileName = t.getReceiptFileName();
        dto.isShared = t.getIsShared();
        dto.isRecurring = t.getIsRecurring();
        dto.isFlaggedUnusual = t.getIsFlaggedUnusual();
        dto.createdAt = t.getCreatedAt();
        return dto;
    }
}
