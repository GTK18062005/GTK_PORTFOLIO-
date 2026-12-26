package com.tharun.chatbot.model;

public record UnansweredQuestionEntry(
        String id,
        String sessionId,
        String question,
        String botReply,
        double topScore,
        String status,
        String timestamp
) {}

