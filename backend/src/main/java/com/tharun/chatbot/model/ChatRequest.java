package com.tharun.chatbot.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

public record ChatRequest(
        @NotBlank(message = "Message must not be empty")
        @Size(max = 1500, message = "Message is too long (max 1500 chars)")
        String message,
        String sessionId,
        List<HistoryTurn> history,
        Map<String, Object> portfolioContext
) {
    public record HistoryTurn(String role, String content) {}
}

