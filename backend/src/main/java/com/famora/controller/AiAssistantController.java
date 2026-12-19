package com.famora.controller;

import com.famora.security.UserPrincipal;
import com.famora.service.AiAssistantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@Tag(name = "AI Financial Assistant", description = "Family-scoped AI insights, predictions, anomaly detection, and Q&A")
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;

    public AiAssistantController(AiAssistantService aiAssistantService) {
        this.aiAssistantService = aiAssistantService;
    }

    @GetMapping("/insights")
    @Operation(summary = "Get AI-powered financial insights based on authenticated family data")
    public ResponseEntity<Map<String, Object>> insights(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(aiAssistantService.getInsights(principal.getFamilyId()));
    }

    @PostMapping("/chat")
    @Operation(summary = "Ask a question to the FAMORA AI financial assistant")
    public ResponseEntity<Map<String, Object>> chat(@AuthenticationPrincipal UserPrincipal principal,
                                                    @RequestBody Map<String, String> body) {
        String question = body.getOrDefault("question", "");
        return ResponseEntity.ok(aiAssistantService.ask(principal.getFamilyId(), question));
    }
}
