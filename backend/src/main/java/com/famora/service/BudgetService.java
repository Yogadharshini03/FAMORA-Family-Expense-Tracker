package com.famora.service;

import com.famora.dto.FinanceDtos.BudgetDto;
import com.famora.dto.FinanceDtos.BudgetRequest;
import com.famora.entity.*;
import com.famora.exception.BadRequestException;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.*;
import com.famora.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final FamilyRepository familyRepository;
    private final TransactionRepository transactionRepository;
    private final AuditService auditService;

    public BudgetService(BudgetRepository budgetRepository,
                         CategoryRepository categoryRepository,
                         FamilyRepository familyRepository,
                         TransactionRepository transactionRepository,
                         AuditService auditService) {
        this.budgetRepository = budgetRepository;
        this.categoryRepository = categoryRepository;
        this.familyRepository = familyRepository;
        this.transactionRepository = transactionRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<BudgetDto> listForPeriod(Long familyId, int year, int month) {
        return budgetRepository.findByFamilyIdAndMonthAndYear(familyId, month, year)
                .stream().map(b -> toDto(familyId, b)).toList();
    }

    @Transactional(readOnly = true)
    public List<BudgetDto> listHistory(Long familyId) {
        return budgetRepository.findByFamilyIdOrderByBudgetYearDescBudgetMonthDesc(familyId)
                .stream().map(b -> toDto(familyId, b)).toList();
    }

    @Transactional
    public BudgetDto save(UserPrincipal principal, Long id, BudgetRequest req) {
        Long familyId = principal.getFamilyId();
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        LocalDate now = LocalDate.now();
        int year = req.budgetYear != null ? req.budgetYear : now.getYear();
        int month = req.budgetMonth != null ? req.budgetMonth : now.getMonthValue();
        String period = req.periodType != null ? req.periodType.toUpperCase() : "MONTHLY";

        Budget b;
        if (id != null) {
            b = budgetRepository.findByIdAndFamilyId(id, familyId)
                    .orElseThrow(() -> new ResourceNotFoundException("Budget not found."));
        } else {
            b = budgetRepository.findByFamilyIdAndCategoryIdAndBudgetYearAndBudgetMonthAndPeriodType(
                    familyId, req.categoryId, year, month, period).orElseGet(Budget::new);
            b.setFamily(family);
        }

        if (req.categoryId != null) {
            b.setCategory(categoryRepository.findAccessibleById(req.categoryId, familyId)
                    .orElseThrow(() -> new BadRequestException("Invalid category.")));
        } else {
            b.setCategory(null);
            if ("MONTHLY".equalsIgnoreCase(period)) {
                family.setMonthlyBudget(req.amountLimit);
                familyRepository.save(family);
            }
        }
        b.setName(req.name.trim());
        b.setAmountLimit(req.amountLimit);
        b.setPeriodType(period);
        b.setBudgetMonth(month);
        b.setBudgetYear(year);
        b.setAlertThresholdPercent(req.alertThresholdPercent != null ? req.alertThresholdPercent : 80);
        b.setNotes(req.notes);
        b = budgetRepository.save(b);
        auditService.log(familyId, principal.getId(), principal.getFullName(),
                id == null ? "CREATE_BUDGET" : "UPDATE_BUDGET", "BUDGET", b.getId(), b.getName());
        return toDto(familyId, b);
    }

    @Transactional
    public void delete(UserPrincipal principal, Long id) {
        Budget b = budgetRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Budget not found."));
        budgetRepository.delete(b);
    }

    public BudgetDto toDto(Long familyId, Budget b) {
        LocalDate start;
        LocalDate end;
        if ("WEEKLY".equalsIgnoreCase(b.getPeriodType())) {
            start = LocalDate.now().with(DayOfWeek.MONDAY);
            end = start.plusDays(6);
        } else if ("YEARLY".equalsIgnoreCase(b.getPeriodType())) {
            start = LocalDate.of(b.getBudgetYear(), 1, 1);
            end = LocalDate.of(b.getBudgetYear(), 12, 31);
        } else {
            start = LocalDate.of(b.getBudgetYear(), b.getBudgetMonth(), 1);
            end = start.withDayOfMonth(start.lengthOfMonth());
        }
        BigDecimal spent = b.getCategory() == null
                ? transactionRepository.sumByFamilyTypeAndDateBetween(familyId, "EXPENSE", start, end)
                : transactionRepository.sumExpenseByFamilyCategoryAndDateBetween(familyId, b.getCategory().getId(), start, end);
        if (spent == null) spent = BigDecimal.ZERO;
        double pct = b.getAmountLimit().compareTo(BigDecimal.ZERO) > 0
                ? spent.multiply(BigDecimal.valueOf(100)).divide(b.getAmountLimit(), 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        BudgetDto dto = new BudgetDto();
        dto.id = b.getId();
        if (b.getCategory() != null) {
            dto.categoryId = b.getCategory().getId();
            dto.categoryName = b.getCategory().getName();
            dto.categoryIcon = b.getCategory().getIcon();
            dto.categoryColor = b.getCategory().getColor();
        } else {
            dto.categoryName = "Overall Household";
            dto.categoryIcon = "pie-chart";
            dto.categoryColor = "#8b5cf6";
        }
        dto.name = b.getName();
        dto.amountLimit = b.getAmountLimit();
        dto.spentAmount = spent;
        dto.remainingAmount = b.getAmountLimit().subtract(spent);
        dto.utilizationPercent = pct;
        dto.status = pct >= 100 ? "EXCEEDED" : (pct >= b.getAlertThresholdPercent() ? "WARNING" : "ON_TRACK");
        dto.periodType = b.getPeriodType();
        dto.budgetMonth = b.getBudgetMonth();
        dto.budgetYear = b.getBudgetYear();
        dto.alertThresholdPercent = b.getAlertThresholdPercent();
        dto.notes = b.getNotes();
        return dto;
    }
}
