package com.famora.controller;

import com.famora.dto.FinanceDtos.FamilyMemberDto;
import com.famora.dto.FinanceDtos.FamilyMemberRequest;
import com.famora.dto.FinanceDtos.InviteMemberRequest;
import com.famora.entity.*;
import com.famora.exception.BadRequestException;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.*;
import com.famora.security.UserPrincipal;
import com.famora.service.AuditService;
import com.famora.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/family")
@Tag(name = "Family Management", description = "Members, invitations, roles, shared spending, and activity logs")
public class FamilyController {

    private static final String[] COLORS = {"#10b981", "#8b5cf6", "#3b82f6", "#f59e0b", "#ec4899", "#06b6d4", "#14b8a6"};

    private final FamilyRepository familyRepository;
    private final FamilyMemberRepository memberRepository;
    private final FamilyInvitationRepository invitationRepository;
    private final TransactionRepository transactionRepository;
    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public FamilyController(FamilyRepository familyRepository,
                            FamilyMemberRepository memberRepository,
                            FamilyInvitationRepository invitationRepository,
                            TransactionRepository transactionRepository,
                            AuditLogRepository auditLogRepository,
                            UserRepository userRepository,
                            NotificationService notificationService,
                            AuditService auditService) {
        this.familyRepository = familyRepository;
        this.memberRepository = memberRepository;
        this.invitationRepository = invitationRepository;
        this.transactionRepository = transactionRepository;
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    @Operation(summary = "Get full family overview with members, spending, invitations, and activity")
    public ResponseEntity<Map<String, Object>> overview(@AuthenticationPrincipal UserPrincipal principal) {
        Long familyId = principal.getFamilyId();
        Family family = familyRepository.findById(familyId)
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));

        LocalDate now = LocalDate.now();
        LocalDate start = now.withDayOfMonth(1);
        LocalDate end = now.withDayOfMonth(now.lengthOfMonth());
        List<Transaction> monthTx = transactionRepository
                .findByFamilyIdAndTransactionDateBetweenOrderByTransactionDateDescCreatedAtDesc(familyId, start, end);

        List<FamilyMember> members = memberRepository.findByFamilyIdOrderByJoinedAtAsc(familyId);
        List<FamilyMemberDto> memberDtos = members.stream().map(m -> {
            FamilyMemberDto d = new FamilyMemberDto();
            d.id = m.getId();
            d.userId = m.getUser() != null ? m.getUser().getId() : null;
            d.displayName = m.getDisplayName();
            d.email = m.getEmail();
            d.relationLabel = m.getRelationLabel();
            d.role = m.getRole();
            d.monthlyAllowance = m.getMonthlyAllowance();
            d.avatarColor = m.getAvatarColor();
            d.status = m.getStatus();
            d.joinedAt = m.getJoinedAt();
            d.monthlySpent = monthTx.stream()
                    .filter(t -> "EXPENSE".equals(t.getType()) && t.getFamilyMember() != null && t.getFamilyMember().getId().equals(m.getId()))
                    .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            d.monthlyContribution = monthTx.stream()
                    .filter(t -> "INCOME".equals(t.getType()) && t.getFamilyMember() != null && t.getFamilyMember().getId().equals(m.getId()))
                    .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            d.sharedSpent = monthTx.stream()
                    .filter(t -> "EXPENSE".equals(t.getType()) && Boolean.TRUE.equals(t.getIsShared()) && t.getFamilyMember() != null && t.getFamilyMember().getId().equals(m.getId()))
                    .map(Transaction::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            return d;
        }).toList();

        List<Map<String, Object>> invitations = invitationRepository.findByFamilyIdOrderByCreatedAtDesc(familyId).stream()
                .map(i -> Map.<String, Object>of(
                        "id", i.getId(),
                        "email", i.getEmail(),
                        "invitedName", i.getInvitedName() != null ? i.getInvitedName() : "",
                        "relationLabel", i.getRelationLabel() != null ? i.getRelationLabel() : "Member",
                        "role", i.getRole(),
                        "token", i.getToken(),
                        "status", i.getStatus(),
                        "expiresAt", i.getExpiresAt().toString(),
                        "createdAt", i.getCreatedAt().toString()
                )).toList();

        List<Map<String, Object>> activity = auditLogRepository.findTop30ByFamilyIdOrderByCreatedAtDesc(familyId).stream()
                .map(a -> Map.<String, Object>of(
                        "id", a.getId(),
                        "userName", a.getUserName() != null ? a.getUserName() : "Member",
                        "action", a.getAction(),
                        "entityType", a.getEntityType(),
                        "details", a.getDetails() != null ? a.getDetails() : "",
                        "createdAt", a.getCreatedAt().toString()
                )).toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("id", family.getId());
        res.put("name", family.getName());
        res.put("currency", family.getCurrency());
        res.put("preferredLanguage", family.getPreferredLanguage());
        res.put("monthlyIncome", family.getMonthlyIncome());
        res.put("monthlyBudget", family.getMonthlyBudget());
        res.put("emergencyFundTargetMonths", family.getEmergencyFundTargetMonths());
        res.put("inviteCode", family.getInviteCode());
        res.put("onboardingCompleted", family.getOnboardingCompleted());
        res.put("members", memberDtos);
        res.put("invitations", invitations);
        res.put("activity", activity);
        return ResponseEntity.ok(res);
    }

    @PutMapping
    @Transactional
    @Operation(summary = "Update family settings (Admin only)")
    public ResponseEntity<Map<String, Object>> updateFamily(@AuthenticationPrincipal UserPrincipal principal,
                                                            @RequestBody Map<String, Object> body) {
        if (!principal.isAdmin()) {
            throw new AccessDeniedException("Only family admins can modify family settings.");
        }
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        if (body.get("name") != null && !body.get("name").toString().isBlank()) {
            family.setName(body.get("name").toString().trim());
        }
        if (body.get("currency") != null) family.setCurrency(body.get("currency").toString().toUpperCase());
        if (body.get("preferredLanguage") != null) family.setPreferredLanguage(body.get("preferredLanguage").toString());
        if (body.get("monthlyIncome") != null) family.setMonthlyIncome(new BigDecimal(body.get("monthlyIncome").toString()));
        if (body.get("monthlyBudget") != null) family.setMonthlyBudget(new BigDecimal(body.get("monthlyBudget").toString()));
        if (body.get("emergencyFundTargetMonths") != null) {
            family.setEmergencyFundTargetMonths(Integer.parseInt(body.get("emergencyFundTargetMonths").toString()));
        }
        familyRepository.save(family);
        auditService.log(family.getId(), principal.getId(), principal.getFullName(),
                "UPDATE_FAMILY", "FAMILY", family.getId(), "Updated family settings");
        return ResponseEntity.ok(Map.of("message", "Family settings saved.", "name", family.getName(), "currency", family.getCurrency()));
    }

    @PostMapping("/members")
    @Transactional
    @Operation(summary = "Add a family member profile")
    public ResponseEntity<Map<String, Object>> addMember(@AuthenticationPrincipal UserPrincipal principal,
                                                         @Valid @RequestBody FamilyMemberRequest req) {
        if (!principal.isAdmin()) {
            throw new AccessDeniedException("Only family admins can add members.");
        }
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        int count = memberRepository.findByFamilyIdOrderByJoinedAtAsc(family.getId()).size();
        FamilyMember m = new FamilyMember();
        m.setFamily(family);
        m.setDisplayName(req.displayName.trim());
        m.setEmail(req.email);
        m.setRelationLabel(req.relationLabel != null ? req.relationLabel : "Member");
        m.setRole("ADMIN".equalsIgnoreCase(req.role) ? "ADMIN" : "MEMBER");
        m.setMonthlyAllowance(req.monthlyAllowance != null ? req.monthlyAllowance : BigDecimal.ZERO);
        m.setAvatarColor(req.avatarColor != null ? req.avatarColor : COLORS[count % COLORS.length]);
        m.setStatus("ACTIVE");
        m = memberRepository.save(m);
        auditService.log(family.getId(), principal.getId(), principal.getFullName(),
                "ADD_MEMBER", "FAMILY_MEMBER", m.getId(), "Added member " + m.getDisplayName());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("id", m.getId(), "displayName", m.getDisplayName()));
    }

    @PatchMapping("/members/{id}/role")
    @Transactional
    @Operation(summary = "Update a family member role (Admin only)")
    public ResponseEntity<Map<String, String>> updateRole(@AuthenticationPrincipal UserPrincipal principal,
                                                          @PathVariable Long id,
                                                          @RequestBody Map<String, String> body) {
        if (!principal.isAdmin()) {
            throw new AccessDeniedException("Only family admins can change member roles.");
        }
        FamilyMember m = memberRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Member not found."));
        String newRole = "ADMIN".equalsIgnoreCase(body.get("role")) ? "ADMIN" : "MEMBER";
        m.setRole(newRole);
        memberRepository.save(m);
        auditService.log(principal.getFamilyId(), principal.getId(), principal.getFullName(),
                "UPDATE_ROLE", "FAMILY_MEMBER", m.getId(), m.getDisplayName() + " → " + newRole);
        return ResponseEntity.ok(Map.of("message", "Role updated to " + newRole));
    }

    @DeleteMapping("/members/{id}")
    @Transactional
    @Operation(summary = "Remove a family member (Admin only)")
    public ResponseEntity<Map<String, String>> removeMember(@AuthenticationPrincipal UserPrincipal principal,
                                                            @PathVariable Long id) {
        if (!principal.isAdmin()) {
            throw new AccessDeniedException("Only family admins can remove members.");
        }
        if (Objects.equals(principal.getFamilyMemberId(), id)) {
            throw new BadRequestException("You cannot remove yourself from the family.");
        }
        FamilyMember m = memberRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Member not found."));
        memberRepository.delete(m);
        auditService.log(principal.getFamilyId(), principal.getId(), principal.getFullName(),
                "REMOVE_MEMBER", "FAMILY_MEMBER", id, "Removed " + m.getDisplayName());
        return ResponseEntity.ok(Map.of("message", "Member removed."));
    }

    @PostMapping("/invitations")
    @Transactional
    @Operation(summary = "Invite a new family member by email")
    public ResponseEntity<Map<String, Object>> invite(@AuthenticationPrincipal UserPrincipal principal,
                                                      @Valid @RequestBody InviteMemberRequest req) {
        if (!principal.isAdmin()) {
            throw new AccessDeniedException("Only family admins can invite new members.");
        }
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        User inviter = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        FamilyInvitation inv = new FamilyInvitation();
        inv.setFamily(family);
        inv.setInvitedByUser(inviter);
        inv.setEmail(req.email.trim().toLowerCase());
        inv.setInvitedName(req.invitedName);
        inv.setRelationLabel(req.relationLabel != null ? req.relationLabel : "Member");
        inv.setRole("ADMIN".equalsIgnoreCase(req.role) ? "ADMIN" : "MEMBER");
        inv.setToken(UUID.randomUUID().toString().replace("-", ""));
        inv.setStatus("PENDING");
        inv.setExpiresAt(LocalDateTime.now().plusDays(7));
        inv = invitationRepository.save(inv);

        notificationService.create(family.getId(), null, "FAMILY_INVITE",
                "Invitation Sent", "Invited " + inv.getEmail() + " to join " + family.getName() + ".",
                "INFO", "/family");
        auditService.log(family.getId(), principal.getId(), principal.getFullName(),
                "INVITE_MEMBER", "INVITATION", inv.getId(), "Invited " + inv.getEmail());

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "id", inv.getId(),
                "email", inv.getEmail(),
                "token", inv.getToken(),
                "inviteCode", family.getInviteCode(),
                "status", inv.getStatus()
        ));
    }

    @PostMapping("/invitations/accept")
    @Transactional
    @Operation(summary = "Accept a family invitation using its token")
    public ResponseEntity<Map<String, String>> acceptInvite(@AuthenticationPrincipal UserPrincipal principal,
                                                            @RequestBody Map<String, String> body) {
        String token = body.get("token");
        if (token == null || token.isBlank()) throw new BadRequestException("Invitation token is required.");
        FamilyInvitation inv = invitationRepository.findByToken(token.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found."));
        if (!"PENDING".equals(inv.getStatus()) || inv.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Invitation is no longer valid.");
        }
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (memberRepository.findByFamilyIdAndUserId(inv.getFamily().getId(), user.getId()).isEmpty()) {
            FamilyMember m = new FamilyMember();
            m.setFamily(inv.getFamily());
            m.setUser(user);
            m.setDisplayName(user.getFullName());
            m.setEmail(user.getEmail());
            m.setRelationLabel(inv.getRelationLabel());
            m.setRole(inv.getRole());
            m.setAvatarColor(COLORS[(int) (user.getId() % COLORS.length)]);
            m.setStatus("ACTIVE");
            memberRepository.save(m);
        }
        inv.setStatus("ACCEPTED");
        inv.setRespondedAt(LocalDateTime.now());
        invitationRepository.save(inv);
        return ResponseEntity.ok(Map.of("message", "Invitation accepted!"));
    }

    @DeleteMapping("/invitations/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> cancelInvite(@AuthenticationPrincipal UserPrincipal principal,
                                                            @PathVariable Long id) {
        if (!principal.isAdmin()) throw new AccessDeniedException("Only admins can cancel invitations.");
        FamilyInvitation inv = invitationRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Invitation not found."));
        invitationRepository.delete(inv);
        return ResponseEntity.ok(Map.of("message", "Invitation cancelled."));
    }
}
