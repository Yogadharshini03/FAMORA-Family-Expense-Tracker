package com.famora.controller;

import com.famora.dto.FinanceDtos.*;
import com.famora.entity.RecurringTransaction;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.RecurringTransactionRepository;
import com.famora.security.UserPrincipal;
import com.famora.service.TransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/transactions")
@Tag(name = "Transactions", description = "Income, expense, filtering, smart category suggestion, and recurring templates")
public class TransactionController {

    private final TransactionService transactionService;
    private final RecurringTransactionRepository recurringRepository;

    public TransactionController(TransactionService transactionService,
                                 RecurringTransactionRepository recurringRepository) {
        this.transactionService = transactionService;
        this.recurringRepository = recurringRepository;
    }

    @GetMapping
    @Operation(summary = "List and filter transactions for the authenticated family")
    public ResponseEntity<List<TransactionDto>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long memberId,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(transactionService.listFiltered(
                principal.getFamilyId(), search, type, categoryId, memberId, paymentMethod, startDate, endDate));
    }

    @PostMapping
    @Operation(summary = "Create a new income or expense transaction")
    public ResponseEntity<TransactionDto> create(@AuthenticationPrincipal UserPrincipal principal,
                                                 @Valid @RequestBody TransactionRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(transactionService.create(principal, req));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing family transaction")
    public ResponseEntity<TransactionDto> update(@AuthenticationPrincipal UserPrincipal principal,
                                                 @PathVariable Long id,
                                                 @Valid @RequestBody TransactionRequest req) {
        return ResponseEntity.ok(transactionService.update(principal, id, req));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a family transaction")
    public ResponseEntity<Map<String, String>> delete(@AuthenticationPrincipal UserPrincipal principal,
                                                      @PathVariable Long id) {
        transactionService.delete(principal, id);
        return ResponseEntity.ok(Map.of("message", "Transaction deleted."));
    }

    @GetMapping("/suggest-category")
    @Operation(summary = "Smart category suggestion based on transaction title")
    public ResponseEntity<CategoryDto> suggestCategory(@AuthenticationPrincipal UserPrincipal principal,
                                                       @RequestParam String title) {
        return ResponseEntity.ok(transactionService.suggestCategory(principal.getFamilyId(), title));
    }

    @GetMapping("/recurring")
    @Operation(summary = "List recurring transaction templates")
    public ResponseEntity<List<Map<String, Object>>> listRecurring(@AuthenticationPrincipal UserPrincipal principal) {
        List<RecurringTransaction> items = recurringRepository.findByFamilyIdOrderByNextRunDateAsc(principal.getFamilyId());
        return ResponseEntity.ok(items.stream().map(r -> Map.<String, Object>of(
                "id", r.getId(),
                "title", r.getTitle(),
                "amount", r.getAmount(),
                "type", r.getType(),
                "paymentMethod", r.getPaymentMethod(),
                "frequency", r.getFrequency(),
                "nextRunDate", r.getNextRunDate().toString(),
                "active", r.getActive(),
                "categoryName", r.getCategory() != null ? r.getCategory().getName() : "General",
                "memberName", r.getFamilyMember() != null ? r.getFamilyMember().getDisplayName() : "Family"
        )).toList());
    }

    @PatchMapping("/recurring/{id}/toggle")
    @Operation(summary = "Pause or resume a recurring transaction template")
    public ResponseEntity<Map<String, Object>> toggleRecurring(@AuthenticationPrincipal UserPrincipal principal,
                                                               @PathVariable Long id) {
        RecurringTransaction rt = recurringRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Recurring transaction not found."));
        rt.setActive(!Boolean.TRUE.equals(rt.getActive()));
        recurringRepository.save(rt);
        return ResponseEntity.ok(Map.of("id", rt.getId(), "active", rt.getActive()));
    }

    @DeleteMapping("/recurring/{id}")
    @Operation(summary = "Delete a recurring transaction template")
    public ResponseEntity<Map<String, String>> deleteRecurring(@AuthenticationPrincipal UserPrincipal principal,
                                                               @PathVariable Long id) {
        RecurringTransaction rt = recurringRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Recurring transaction not found."));
        recurringRepository.delete(rt);
        return ResponseEntity.ok(Map.of("message", "Recurring rule deleted."));
    }
}
