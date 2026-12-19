package com.famora.controller;

import com.famora.dto.FinanceDtos.CategoryDto;
import com.famora.dto.FinanceDtos.CategoryRequest;
import com.famora.entity.*;
import com.famora.exception.ResourceNotFoundException;
import com.famora.repository.*;
import com.famora.security.UserPrincipal;
import com.famora.service.FileStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
@Tag(name = "Utilities", description = "Categories, calendar events, notifications, global search, and receipt uploads")
public class MiscController {

    private final CategoryRepository categoryRepository;
    private final FamilyRepository familyRepository;
    private final NotificationRepository notificationRepository;
    private final BillRepository billRepository;
    private final LoanRepository loanRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final TransactionRepository transactionRepository;
    private final RecurringTransactionRepository recurringRepository;
    private final SavingsGoalRepository goalRepository;
    private final FileStorageService fileStorageService;

    public MiscController(CategoryRepository categoryRepository,
                          FamilyRepository familyRepository,
                          NotificationRepository notificationRepository,
                          BillRepository billRepository,
                          LoanRepository loanRepository,
                          SubscriptionRepository subscriptionRepository,
                          TransactionRepository transactionRepository,
                          RecurringTransactionRepository recurringRepository,
                          SavingsGoalRepository goalRepository,
                          FileStorageService fileStorageService) {
        this.categoryRepository = categoryRepository;
        this.familyRepository = familyRepository;
        this.notificationRepository = notificationRepository;
        this.billRepository = billRepository;
        this.loanRepository = loanRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.transactionRepository = transactionRepository;
        this.recurringRepository = recurringRepository;
        this.goalRepository = goalRepository;
        this.fileStorageService = fileStorageService;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryDto>> listCategories(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(categoryRepository.findAllForFamily(principal.getFamilyId()).stream().map(c -> {
            CategoryDto d = new CategoryDto();
            d.id = c.getId();
            d.name = c.getName();
            d.type = c.getType();
            d.icon = c.getIcon();
            d.color = c.getColor();
            d.isDefault = c.getIsDefault();
            d.isSelected = c.getIsSelected();
            return d;
        }).toList());
    }

    @PostMapping("/categories")
    @Transactional
    public ResponseEntity<CategoryDto> createCategory(@AuthenticationPrincipal UserPrincipal principal,
                                                      @Valid @RequestBody CategoryRequest req) {
        Family family = familyRepository.findById(principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Family not found."));
        Category c = new Category();
        c.setFamily(family);
        c.setName(req.name.trim());
        c.setType(req.type.toUpperCase());
        c.setIcon(req.icon != null ? req.icon : "tag");
        c.setColor(req.color != null ? req.color : "#10b981");
        c.setIsDefault(false);
        c.setIsSelected(true);
        c = categoryRepository.save(c);
        CategoryDto d = new CategoryDto();
        d.id = c.getId();
        d.name = c.getName();
        d.type = c.getType();
        d.icon = c.getIcon();
        d.color = c.getColor();
        d.isDefault = false;
        d.isSelected = true;
        return ResponseEntity.status(HttpStatus.CREATED).body(d);
    }

    @GetMapping("/notifications")
    public ResponseEntity<Map<String, Object>> notifications(@AuthenticationPrincipal UserPrincipal principal) {
        Long fid = principal.getFamilyId();
        List<Notification> list = notificationRepository.findTop50ByFamilyIdOrderByCreatedAtDesc(fid);
        long unread = notificationRepository.countByFamilyIdAndIsReadFalse(fid);
        return ResponseEntity.ok(Map.of(
                "unreadCount", unread,
                "items", list.stream().map(n -> Map.<String, Object>of(
                        "id", n.getId(),
                        "type", n.getType(),
                        "title", n.getTitle(),
                        "message", n.getMessage(),
                        "severity", n.getSeverity(),
                        "actionUrl", n.getActionUrl() != null ? n.getActionUrl() : "/",
                        "isRead", n.getIsRead(),
                        "createdAt", n.getCreatedAt().toString()
                )).toList()
        ));
    }

    @PatchMapping("/notifications/{id}/read")
    @Transactional
    public ResponseEntity<Map<String, Object>> markRead(@AuthenticationPrincipal UserPrincipal principal,
                                                        @PathVariable Long id) {
        Notification n = notificationRepository.findByIdAndFamilyId(id, principal.getFamilyId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        n.setIsRead(true);
        notificationRepository.save(n);
        return ResponseEntity.ok(Map.of("id", n.getId(), "isRead", true));
    }

    @PostMapping("/notifications/read-all")
    @Transactional
    public ResponseEntity<Map<String, String>> markAllRead(@AuthenticationPrincipal UserPrincipal principal) {
        List<Notification> unread = notificationRepository.findByFamilyIdAndIsReadFalse(principal.getFamilyId());
        unread.forEach(n -> n.setIsRead(true));
        notificationRepository.saveAll(unread);
        return ResponseEntity.ok(Map.of("message", "All notifications marked as read."));
    }

    @GetMapping("/calendar")
    @Operation(summary = "Get financial events for a calendar month")
    public ResponseEntity<List<Map<String, Object>>> calendar(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        Long fid = principal.getFamilyId();
        LocalDate now = LocalDate.now();
        int y = year != null ? year : now.getYear();
        int m = month != null ? month : now.getMonthValue();
        LocalDate start = LocalDate.of(y, m, 1);
        LocalDate end = start.withDayOfMonth(start.lengthOfMonth());
        List<Map<String, Object>> events = new ArrayList<>();

        billRepository.findByFamilyIdAndDueDateBetweenOrderByDueDateAsc(fid, start, end).forEach(b ->
                events.add(Map.of("id", "bill-" + b.getId(), "date", b.getDueDate().toString(), "title", b.getName(),
                        "type", "BILL", "amount", b.getAmount(), "status", b.getStatus(), "color", "#f59e0b")));

        loanRepository.findByFamilyIdAndStatus(fid, "ACTIVE").forEach(l -> {
            int day = Math.min(l.getDueDayOfMonth(), start.lengthOfMonth());
            events.add(Map.of("id", "emi-" + l.getId(), "date", LocalDate.of(y, m, day).toString(), "title", l.getName() + " EMI",
                    "type", "EMI", "amount", l.getMonthlyEmi(), "status", "SCHEDULED", "color", "#ef4444"));
        });

        subscriptionRepository.findByFamilyIdAndActiveTrueAndNextBillingDateBetween(fid, start, end).forEach(s ->
                events.add(Map.of("id", "sub-" + s.getId(), "date", s.getNextBillingDate().toString(), "title", s.getName(),
                        "type", "SUBSCRIPTION", "amount", s.getAmount(), "status", "ACTIVE", "color", "#8b5cf6")));

        recurringRepository.findByFamilyIdAndActiveTrueAndNextRunDateBetween(fid, start, end).forEach(r ->
                events.add(Map.of("id", "rec-" + r.getId(), "date", r.getNextRunDate().toString(), "title", r.getTitle(),
                        "type", "INCOME".equals(r.getType()) ? "INCOME" : "RECURRING", "amount", r.getAmount(),
                        "status", "SCHEDULED", "color", "INCOME".equals(r.getType()) ? "#10b981" : "#3b82f6")));

        transactionRepository.findByFamilyIdAndTransactionDateBetweenOrderByTransactionDateDescCreatedAtDesc(fid, start, end)
                .stream().filter(t -> "INCOME".equals(t.getType())).forEach(t ->
                        events.add(Map.of("id", "tx-" + t.getId(), "date", t.getTransactionDate().toString(), "title", t.getTitle(),
                                "type", "INCOME", "amount", t.getAmount(), "status", "COMPLETED", "color", "#10b981")));

        events.sort(Comparator.comparing(e -> e.get("date").toString()));
        return ResponseEntity.ok(events);
    }

    @GetMapping("/search")
    @Operation(summary = "Global search across transactions, bills, and savings goals")
    public ResponseEntity<Map<String, Object>> search(@AuthenticationPrincipal UserPrincipal principal,
                                                      @RequestParam String q) {
        Long fid = principal.getFamilyId();
        String query = q == null ? "" : q.trim().toLowerCase();
        var txHits = transactionRepository.searchByFamily(fid, query).stream().limit(8)
                .map(t -> Map.<String, Object>of("id", t.getId(), "title", t.getTitle(), "amount", t.getAmount(),
                        "type", t.getType(), "date", t.getTransactionDate().toString(), "href", "/transactions")).toList();
        var billHits = billRepository.findByFamilyIdOrderByDueDateAsc(fid).stream()
                .filter(b -> b.getName().toLowerCase().contains(query)).limit(5)
                .map(b -> Map.<String, Object>of("id", b.getId(), "title", b.getName(), "amount", b.getAmount(),
                        "date", b.getDueDate().toString(), "href", "/bills")).toList();
        var goalHits = goalRepository.findByFamilyIdOrderByCreatedAtDesc(fid).stream()
                .filter(g -> g.getName().toLowerCase().contains(query)).limit(5)
                .map(g -> Map.<String, Object>of("id", g.getId(), "title", g.getName(), "amount", g.getTargetAmount(),
                        "href", "/savings")).toList();
        return ResponseEntity.ok(Map.of("transactions", txHits, "bills", billHits, "goals", goalHits));
    }

    @PostMapping(value = "/files/receipts", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload a transaction receipt image or PDF (max 5MB)")
    public ResponseEntity<Map<String, String>> uploadReceipt(@AuthenticationPrincipal UserPrincipal principal,
                                                             @RequestParam("file") MultipartFile file) {
        var stored = fileStorageService.storeReceipt(file, principal.getFamilyId());
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "url", stored.url(),
                "fileName", stored.originalName(),
                "storedName", stored.storedName()
        ));
    }

    @GetMapping("/files/receipts/{filename}")
    @Operation(summary = "Download a receipt belonging to the authenticated family")
    public ResponseEntity<Resource> getReceipt(@AuthenticationPrincipal UserPrincipal principal,
                                               @PathVariable String filename) {
        Resource resource = fileStorageService.loadReceipt(principal.getFamilyId(), filename);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }
}
