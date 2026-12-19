package com.famora.controller;

import com.famora.dto.FinanceDtos.BudgetDto;
import com.famora.dto.FinanceDtos.BudgetRequest;
import com.famora.security.UserPrincipal;
import com.famora.service.BudgetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/budgets")
@Tag(name = "Budgets", description = "Monthly, weekly, and category-wise smart budget tracking")
public class BudgetController {

    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    @GetMapping
    @Operation(summary = "Get budgets with real-time utilization for a given month and year")
    public ResponseEntity<List<BudgetDto>> list(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        LocalDate now = LocalDate.now();
        int y = year != null ? year : now.getYear();
        int m = month != null ? month : now.getMonthValue();
        return ResponseEntity.ok(budgetService.listForPeriod(principal.getFamilyId(), y, m));
    }

    @GetMapping("/history")
    @Operation(summary = "Get full budget history across periods")
    public ResponseEntity<List<BudgetDto>> history(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(budgetService.listHistory(principal.getFamilyId()));
    }

    @PostMapping
    @Operation(summary = "Create or upsert a budget")
    public ResponseEntity<BudgetDto> create(@AuthenticationPrincipal UserPrincipal principal,
                                            @Valid @RequestBody BudgetRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(budgetService.save(principal, null, req));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a budget limit or threshold")
    public ResponseEntity<BudgetDto> update(@AuthenticationPrincipal UserPrincipal principal,
                                            @PathVariable Long id,
                                            @Valid @RequestBody BudgetRequest req) {
        return ResponseEntity.ok(budgetService.save(principal, id, req));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a budget")
    public ResponseEntity<Map<String, String>> delete(@AuthenticationPrincipal UserPrincipal principal,
                                                      @PathVariable Long id) {
        budgetService.delete(principal, id);
        return ResponseEntity.ok(Map.of("message", "Budget deleted."));
    }
}
