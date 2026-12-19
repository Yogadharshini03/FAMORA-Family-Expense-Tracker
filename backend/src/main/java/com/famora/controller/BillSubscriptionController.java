package com.famora.controller;

import com.famora.dto.FinanceDtos.BillRequest;
import com.famora.dto.FinanceDtos.SubscriptionRequest;
import com.famora.entity.*;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.*;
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

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@Tag(name = "Bills & Subscriptions", description = "Utility bills, rent, insurance, OTT subscriptions, and reminders")
public class BillSubscriptionController {

    private final BillRepository billRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final FamilyRepository familyRepository;
    private final CategoryRepository categoryRepository;
    private final AuditService auditService;

    public BillSubscriptionController(BillRepository billRepository,
                                      SubscriptionRepository subscriptionRepository,
                                      FamilyRepository familyRepository,
                                      CategoryRepository categoryRepository,
                                      AuditService auditService) {
        this.billRepository = billRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.familyRepository = familyRepository;
        this.categoryRepository = categoryRepository;
        this.auditService = auditService;
    }

    @GetMapping("/bills")
    public ResponseEntity<List<Map<String, Object>>> listBills(@AuthenticationPrincipal UserPrincipal principal) {
        LocalDate today = LocalDate.now();
        return ResponseEntity.ok(billRepository.findByFamilyIdOrderByDueDateAsc(principal.getFamilyId()).stream().map(b -> {
            String effectiveStatus = "PAID".equals(b.getStatus()) ? "PAID" : (b.getDueDate().isBefore(today) ? "OVERDUE" : "UPCOMING");
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", b.getId());
            m.put("name", b.getName());
            m.put("billType", b.getBillType());
            m.put("provider", b.getProvider());
            m.put("amount", b.getAmount());
            m.put("dueDate", b.getDueDate().toString());
            m.put("frequency", b.getFrequency());
            m.put("autoPay", b.getAutoPay());
            m.put("reminderDaysBefore", b.getReminderDaysBefore());
            m.put("status", effectiveStatus);
            m.put("lastPaidDate", b.getLastPaidDate() != null ? b.getLastPaidDate().toString() : null);
            m.put("notes", b.getNotes());
            return m;
        }).toList());
    }

    @PostMapping("/bills")
    @Transactional
    @Operation(summary = "Create a new bill reminder")
    public ResponseEntity<Map<String, Object>> createBill(@AuthenticationPrincipal UserPrincipal principal,
                                                          @Valid @RequestBody BillRequest req) {
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        Bill b = new Bill();
        b.setFamily(family);
        if (req.categoryId != null) {
            categoryRepository.findAccessibleById(req.categoryId, family.getId()).ifPresent(b::setCategory);
        }
        b.setName(req.name.trim());
        b.setBillType(req.billType != null ? req.billType.toUpperCase() : "UTILITY");
        b.setProvider(req.provider);
        b.setAmount(req.amount);
        b.setDueDate(req.dueDate);
        b.setFrequency(req.frequency != null ? req.frequency.toUpperCase() : "MONTHLY");
        b.setAutoPay(Boolean.TRUE.equals(req.autoPay));
        b.setReminderDaysBefore(req.reminderDaysBefore != null ? req.reminderDaysBefore : 3);
        b.setStatus(req.dueDate.isBefore(LocalDate.now()) ? "OVERDUE" : "UPCOMING");
        b.setNotes(req.notes);
        b = billRepository.save(b);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", b.getId(), "name", b.getName()));
    }

    @PostMapping("/bills/{id}/pay")
    @Transactional
    @Operation(summary = "Mark a bill as paid")
    public ResponseEntity<Map<String, Object>> payBill(@AuthenticationPrincipal UserPrincipal principal,
                                                       @PathVariable Long id) {
        Bill b = billRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found."));
        b.setStatus("PAID");
        b.setLastPaidDate(LocalDate.now());
        billRepository.save(b);
        auditService.log(principal.getFamilyId(), principal.getId(), principal.getFullName(),
                "PAY_BILL", "BILL", b.getId(), "Marked " + b.getName() + " as paid");
        return ResponseEntity.ok(Map.of("id", b.getId(), "status", "PAID"));
    }

    @DeleteMapping("/bills/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> deleteBill(@AuthenticationPrincipal UserPrincipal principal,
                                                          @PathVariable Long id) {
        Bill b = billRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Bill not found."));
        billRepository.delete(b);
        return ResponseEntity.ok(Map.of("message", "Bill deleted."));
    }

    @GetMapping("/subscriptions")
    public ResponseEntity<List<Map<String, Object>>> listSubs(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(subscriptionRepository.findByFamilyIdOrderByNextBillingDateAsc(principal.getFamilyId()).stream().map(s -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", s.getId());
            m.put("name", s.getName());
            m.put("provider", s.getProvider());
            m.put("category", s.getCategory());
            m.put("amount", s.getAmount());
            m.put("billingCycle", s.getBillingCycle());
            m.put("nextBillingDate", s.getNextBillingDate().toString());
            m.put("paymentMethod", s.getPaymentMethod());
            m.put("autoRenew", s.getAutoRenew());
            m.put("active", s.getActive());
            m.put("notes", s.getNotes());
            return m;
        }).toList());
    }

    @PostMapping("/subscriptions")
    @Transactional
    @Operation(summary = "Add a recurring subscription")
    public ResponseEntity<Map<String, Object>> createSub(@AuthenticationPrincipal UserPrincipal principal,
                                                         @Valid @RequestBody SubscriptionRequest req) {
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        Subscription s = new Subscription();
        s.setFamily(family);
        s.setName(req.name.trim());
        s.setProvider(req.provider);
        s.setCategory(req.category != null ? req.category.toUpperCase() : "OTT");
        s.setAmount(req.amount);
        s.setBillingCycle(req.billingCycle != null ? req.billingCycle.toUpperCase() : "MONTHLY");
        s.setNextBillingDate(req.nextBillingDate);
        s.setPaymentMethod(req.paymentMethod != null ? req.paymentMethod.toUpperCase() : "CARD");
        s.setAutoRenew(req.autoRenew != null ? req.autoRenew : true);
        s.setActive(true);
        s.setNotes(req.notes);
        s = subscriptionRepository.save(s);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", s.getId(), "name", s.getName()));
    }

    @PatchMapping("/subscriptions/{id}/toggle")
    @Transactional
    public ResponseEntity<Map<String, Object>> toggleSub(@AuthenticationPrincipal UserPrincipal principal,
                                                         @PathVariable Long id) {
        Subscription s = subscriptionRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found."));
        s.setActive(!Boolean.TRUE.equals(s.getActive()));
        subscriptionRepository.save(s);
        return ResponseEntity.ok(Map.of("id", s.getId(), "active", s.getActive()));
    }

    @DeleteMapping("/subscriptions/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> deleteSub(@AuthenticationPrincipal UserPrincipal principal,
                                                         @PathVariable Long id) {
        Subscription s = subscriptionRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found."));
        subscriptionRepository.delete(s);
        return ResponseEntity.ok(Map.of("message", "Subscription deleted."));
    }
}
