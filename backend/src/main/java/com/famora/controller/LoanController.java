package com.famora.controller;

import com.famora.dto.FinanceDtos.EmiPaymentRequest;
import com.famora.dto.FinanceDtos.LoanRequest;
import com.famora.entity.EmiPayment;
import com.famora.entity.Family;
import com.famora.entity.Loan;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.EmiPaymentRepository;
import com.famora.repository.FamilyRepository;
import com.famora.repository.LoanRepository;
import com.famora.security.UserPrincipal;
import com.famora.service.AuditService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/loans")
@Tag(name = "Loans & EMI", description = "Track loans, record EMI payments, view history, and calculate EMIs")
public class LoanController {

    private final LoanRepository loanRepository;
    private final EmiPaymentRepository emiPaymentRepository;
    private final FamilyRepository familyRepository;
    private final AuditService auditService;

    public LoanController(LoanRepository loanRepository,
                          EmiPaymentRepository emiPaymentRepository,
                          FamilyRepository familyRepository,
                          AuditService auditService) {
        this.loanRepository = loanRepository;
        this.emiPaymentRepository = emiPaymentRepository;
        this.familyRepository = familyRepository;
        this.auditService = auditService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "List all loans with payment history")
    public ResponseEntity<List<Map<String, Object>>> list(@AuthenticationPrincipal UserPrincipal principal) {
        Long familyId = principal.getFamilyId();
        List<Loan> loans = loanRepository.findByFamilyIdOrderByNextDueDateAsc(familyId);
        return ResponseEntity.ok(loans.stream().map(this::toMap).toList());
    }

    @PostMapping
    @Transactional
    @Operation(summary = "Add a new loan and automatically compute monthly EMI")
    public ResponseEntity<Map<String, Object>> create(@AuthenticationPrincipal UserPrincipal principal,
                                                      @Valid @RequestBody LoanRequest req) {
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        Loan l = new Loan();
        l.setFamily(family);
        l.setName(req.name.trim());
        l.setLender(req.lender);
        l.setLoanType(req.loanType != null ? req.loanType.toUpperCase() : "PERSONAL");
        l.setPrincipalAmount(req.principalAmount);
        l.setInterestRate(req.interestRate);
        l.setTenureMonths(req.tenureMonths);
        BigDecimal emi = req.monthlyEmi != null && req.monthlyEmi.compareTo(BigDecimal.ZERO) > 0
                ? req.monthlyEmi
                : calculateEmiValue(req.principalAmount, req.interestRate, req.tenureMonths);
        l.setMonthlyEmi(emi);
        l.setRemainingBalance(req.remainingBalance != null ? req.remainingBalance : req.principalAmount);
        LocalDate start = req.startDate != null ? req.startDate : LocalDate.now();
        l.setStartDate(start);
        int dueDay = req.dueDayOfMonth != null ? Math.min(28, Math.max(1, req.dueDayOfMonth)) : 5;
        l.setDueDayOfMonth(dueDay);
        LocalDate today = LocalDate.now();
        LocalDate next = today.withDayOfMonth(Math.min(dueDay, today.lengthOfMonth()));
        if (next.isBefore(today)) next = next.plusMonths(1);
        l.setNextDueDate(next);
        l.setStatus(l.getRemainingBalance().compareTo(BigDecimal.ZERO) <= 0 ? "PAID_OFF" : "ACTIVE");
        l.setNotes(req.notes);
        l = loanRepository.save(l);

        auditService.log(family.getId(), principal.getId(), principal.getFullName(),
                "CREATE_LOAN", "LOAN", l.getId(), l.getName() + " EMI " + l.getMonthlyEmi());
        return ResponseEntity.status(HttpStatus.CREATED).body(toMap(l));
    }

    @PostMapping("/{id}/pay")
    @Transactional
    @Operation(summary = "Record an EMI payment for a loan")
    public ResponseEntity<Map<String, Object>> recordPayment(@AuthenticationPrincipal UserPrincipal principal,
                                                             @PathVariable Long id,
                                                             @Valid @RequestBody EmiPaymentRequest req) {
        Loan l = loanRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found."));

        BigDecimal monthlyRate = l.getInterestRate().divide(BigDecimal.valueOf(1200), 8, RoundingMode.HALF_UP);
        BigDecimal interestPart = l.getRemainingBalance().multiply(monthlyRate).setScale(2, RoundingMode.HALF_UP);
        if (interestPart.compareTo(req.amountPaid) > 0) interestPart = req.amountPaid;
        BigDecimal principalPart = req.amountPaid.subtract(interestPart);
        BigDecimal remaining = l.getRemainingBalance().subtract(principalPart).max(BigDecimal.ZERO);

        EmiPayment p = new EmiPayment();
        p.setLoan(l);
        p.setFamily(l.getFamily());
        p.setPaymentDate(req.paymentDate != null ? req.paymentDate : LocalDate.now());
        p.setAmountPaid(req.amountPaid);
        p.setPrincipalComponent(principalPart);
        p.setInterestComponent(interestPart);
        p.setRemainingAfterPayment(remaining);
        p.setPaymentMethod(req.paymentMethod != null ? req.paymentMethod.toUpperCase() : "BANK_TRANSFER");
        p.setNotes(req.notes);
        emiPaymentRepository.save(p);

        l.setRemainingBalance(remaining);
        l.setNextDueDate(l.getNextDueDate().plusMonths(1));
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            l.setStatus("PAID_OFF");
        }
        l = loanRepository.save(l);

        auditService.log(l.getFamily().getId(), principal.getId(), principal.getFullName(),
                "PAY_EMI", "LOAN", l.getId(), "Paid " + req.amountPaid + " for " + l.getName());
        return ResponseEntity.ok(toMap(l));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> delete(@AuthenticationPrincipal UserPrincipal principal,
                                                      @PathVariable Long id) {
        Loan l = loanRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Loan not found."));
        loanRepository.delete(l);
        return ResponseEntity.ok(Map.of("message", "Loan deleted."));
    }

    @GetMapping("/emi-calculator")
    @Operation(summary = "Calculate EMI, total interest, and total payable amount")
    public ResponseEntity<Map<String, Object>> emiCalculator(
            @RequestParam BigDecimal principal,
            @RequestParam BigDecimal rate,
            @RequestParam int tenureMonths) {
        BigDecimal emi = calculateEmiValue(principal, rate, tenureMonths);
        BigDecimal totalPayable = emi.multiply(BigDecimal.valueOf(tenureMonths)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalInterest = totalPayable.subtract(principal).max(BigDecimal.ZERO);
        return ResponseEntity.ok(Map.of(
                "principal", principal,
                "annualRate", rate,
                "tenureMonths", tenureMonths,
                "monthlyEmi", emi,
                "totalInterest", totalInterest,
                "totalPayable", totalPayable
        ));
    }

    private BigDecimal calculateEmiValue(BigDecimal principal, BigDecimal annualRate, int months) {
        if (months <= 0) return principal;
        if (annualRate == null || annualRate.compareTo(BigDecimal.ZERO) <= 0) {
            return principal.divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP);
        }
        double p = principal.doubleValue();
        double r = annualRate.doubleValue() / 1200.0;
        double factor = Math.pow(1 + r, months);
        double emi = (p * r * factor) / (factor - 1);
        return BigDecimal.valueOf(emi).setScale(2, RoundingMode.HALF_UP);
    }

    private Map<String, Object> toMap(Loan l) {
        BigDecimal paid = l.getPrincipalAmount().subtract(l.getRemainingBalance()).max(BigDecimal.ZERO);
        double progress = l.getPrincipalAmount().compareTo(BigDecimal.ZERO) > 0
                ? paid.multiply(BigDecimal.valueOf(100)).divide(l.getPrincipalAmount(), 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;
        List<Map<String, Object>> payments = emiPaymentRepository
                .findByLoanIdAndFamilyIdOrderByPaymentDateDesc(l.getId(), l.getFamily().getId())
                .stream().map(p -> Map.<String, Object>of(
                        "id", p.getId(),
                        "paymentDate", p.getPaymentDate().toString(),
                        "amountPaid", p.getAmountPaid(),
                        "principalComponent", p.getPrincipalComponent(),
                        "interestComponent", p.getInterestComponent(),
                        "remainingAfterPayment", p.getRemainingAfterPayment(),
                        "paymentMethod", p.getPaymentMethod()
                )).toList();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", l.getId());
        m.put("name", l.getName());
        m.put("lender", l.getLender());
        m.put("loanType", l.getLoanType());
        m.put("principalAmount", l.getPrincipalAmount());
        m.put("interestRate", l.getInterestRate());
        m.put("tenureMonths", l.getTenureMonths());
        m.put("monthlyEmi", l.getMonthlyEmi());
        m.put("remainingBalance", l.getRemainingBalance());
        m.put("paidAmount", paid);
        m.put("progressPercent", Math.min(100.0, progress));
        m.put("startDate", l.getStartDate().toString());
        m.put("dueDayOfMonth", l.getDueDayOfMonth());
        m.put("nextDueDate", l.getNextDueDate().toString());
        m.put("status", l.getStatus());
        m.put("notes", l.getNotes());
        m.put("payments", payments);
        return m;
    }
}
