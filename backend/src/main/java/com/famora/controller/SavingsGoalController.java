package com.famora.controller;

import com.famora.dto.FinanceDtos.ContributeRequest;
import com.famora.dto.FinanceDtos.SavingsGoalDto;
import com.famora.dto.FinanceDtos.SavingsGoalRequest;
import com.famora.entity.Family;
import com.famora.entity.SavingsGoal;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.FamilyRepository;
import com.famora.repository.SavingsGoalRepository;
import com.famora.security.UserPrincipal;
import com.famora.service.AuditService;
import com.famora.service.NotificationService;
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
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/savings-goals")
@Tag(name = "Savings Goals", description = "Create, track, and contribute to family savings goals")
public class SavingsGoalController {

    private final SavingsGoalRepository goalRepository;
    private final FamilyRepository familyRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public SavingsGoalController(SavingsGoalRepository goalRepository,
                                 FamilyRepository familyRepository,
                                 NotificationService notificationService,
                                 AuditService auditService) {
        this.goalRepository = goalRepository;
        this.familyRepository = familyRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @GetMapping
    @Operation(summary = "List all family savings goals")
    public ResponseEntity<List<SavingsGoalDto>> list(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(goalRepository.findByFamilyIdOrderByCreatedAtDesc(principal.getFamilyId())
                .stream().map(this::toDto).toList());
    }

    @PostMapping
    @Transactional
    @Operation(summary = "Create a new savings goal")
    public ResponseEntity<SavingsGoalDto> create(@AuthenticationPrincipal UserPrincipal principal,
                                                 @Valid @RequestBody SavingsGoalRequest req) {
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        SavingsGoal g = new SavingsGoal();
        g.setFamily(family);
        apply(g, req);
        g = goalRepository.save(g);
        auditService.log(family.getId(), principal.getId(), principal.getFullName(),
                "CREATE_GOAL", "SAVINGS_GOAL", g.getId(), g.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(g));
    }

    @PutMapping("/{id}")
    @Transactional
    @Operation(summary = "Update a savings goal")
    public ResponseEntity<SavingsGoalDto> update(@AuthenticationPrincipal UserPrincipal principal,
                                                 @PathVariable Long id,
                                                 @Valid @RequestBody SavingsGoalRequest req) {
        SavingsGoal g = goalRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));
        apply(g, req);
        g = goalRepository.save(g);
        return ResponseEntity.ok(toDto(g));
    }

    @PostMapping("/{id}/contribute")
    @Transactional
    @Operation(summary = "Add a contribution to a savings goal")
    public ResponseEntity<SavingsGoalDto> contribute(@AuthenticationPrincipal UserPrincipal principal,
                                                     @PathVariable Long id,
                                                     @Valid @RequestBody ContributeRequest req) {
        SavingsGoal g = goalRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));
        boolean wasCompleted = "COMPLETED".equalsIgnoreCase(g.getStatus());
        g.setCurrentAmount(g.getCurrentAmount().add(req.amount));
        if (g.getCurrentAmount().compareTo(g.getTargetAmount()) >= 0) {
            g.setStatus("COMPLETED");
            if (!wasCompleted) {
                notificationService.create(principal.getFamilyId(), null, "SAVINGS_PROGRESS",
                        "Goal Achieved: " + g.getName(),
                        "Congratulations! Your family reached 100% of " + g.getName() + "!",
                        "SUCCESS", "/savings");
            }
        }
        g = goalRepository.save(g);
        auditService.log(principal.getFamilyId(), principal.getId(), principal.getFullName(),
                "CONTRIBUTE_GOAL", "SAVINGS_GOAL", g.getId(), "+" + req.amount + " to " + g.getName());
        return ResponseEntity.ok(toDto(g));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> delete(@AuthenticationPrincipal UserPrincipal principal,
                                                      @PathVariable Long id) {
        SavingsGoal g = goalRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Savings goal not found."));
        goalRepository.delete(g);
        return ResponseEntity.ok(Map.of("message", "Savings goal deleted."));
    }

    private void apply(SavingsGoal g, SavingsGoalRequest req) {
        g.setName(req.name.trim());
        g.setCategory(req.category != null ? req.category : "General");
        g.setIcon(req.icon != null ? req.icon : "target");
        g.setColor(req.color != null ? req.color : "#10b981");
        g.setTargetAmount(req.targetAmount);
        g.setCurrentAmount(req.currentAmount != null ? req.currentAmount : BigDecimal.ZERO);
        g.setTargetDate(req.targetDate);
        g.setMonthlyContribution(req.monthlyContribution != null ? req.monthlyContribution : BigDecimal.ZERO);
        g.setNotes(req.notes);
        g.setStatus(g.getCurrentAmount().compareTo(g.getTargetAmount()) >= 0 ? "COMPLETED" : "ACTIVE");
    }

    private SavingsGoalDto toDto(SavingsGoal g) {
        SavingsGoalDto d = new SavingsGoalDto();
        d.id = g.getId();
        d.name = g.getName();
        d.category = g.getCategory();
        d.icon = g.getIcon();
        d.color = g.getColor();
        d.targetAmount = g.getTargetAmount();
        d.currentAmount = g.getCurrentAmount();
        d.targetDate = g.getTargetDate();
        d.monthlyContribution = g.getMonthlyContribution();
        d.progressPercent = g.getTargetAmount().compareTo(BigDecimal.ZERO) > 0
                ? Math.min(100.0, g.getCurrentAmount().multiply(BigDecimal.valueOf(100))
                    .divide(g.getTargetAmount(), 1, RoundingMode.HALF_UP).doubleValue())
                : 0.0;
        d.status = g.getStatus();
        d.notes = g.getNotes();
        return d;
    }
}
