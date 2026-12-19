package com.famora.controller;

import com.famora.security.UserPrincipal;
import com.famora.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@Tag(name = "Reports", description = "Daily, weekly, monthly, and yearly financial reports and analytics")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping
    @Operation(summary = "Generate report for DAILY, WEEKLY, MONTHLY, or YEARLY period")
    public ResponseEntity<Map<String, Object>> generate(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(defaultValue = "MONTHLY") String period,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate refDate) {
        return ResponseEntity.ok(reportService.generateReport(principal.getFamilyId(), period, refDate));
    }
}
