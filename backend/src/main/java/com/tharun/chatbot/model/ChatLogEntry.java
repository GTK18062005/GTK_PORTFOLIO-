package com.tharun.chatbot.model;

public record ChatLogEntry(
        String id,
        String sessionId,
        String userMessage,
        String botReply,
        String source,
        String timestamp
) {}

