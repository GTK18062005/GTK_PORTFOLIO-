package com.tharun.chatbot.controller;

import com.tharun.chatbot.service.PortfolioSyncService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/portfolio")
public class PortfolioController {

    private final PortfolioSyncService portfolioSyncService;

    public PortfolioController(PortfolioSyncService portfolioSyncService) {
        this.portfolioSyncService = portfolioSyncService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getPortfolio() {
        Map<String, Object> state = portfolioSyncService.getPortfolio();
        if (state == null || state.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok(state);
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> savePortfolio(@RequestBody Map<String, Object> payload) {
        if (payload == null || payload.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("saved", false, "message", "Portfolio payload is empty."));
        }
        Instant updatedAt = portfolioSyncService.savePortfolio(payload);
        return ResponseEntity.ok(Map.of(
                "saved", true,
                "updatedAt", updatedAt.toString(),
                "message", "Portfolio saved and synced with AI knowledge base."
        ));
    }
}

