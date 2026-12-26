package com.tharun.chatbot.model;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EscalationRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 120)
        String name,
        @NotBlank(message = "Email is required")
        @Email(message = "Provide a valid email address")
        String email,
        @Size(max = 160)
        String subject,
        @NotBlank(message = "Message is required")
        @Size(max = 3000)
        String message,
        String sessionId
) {}

