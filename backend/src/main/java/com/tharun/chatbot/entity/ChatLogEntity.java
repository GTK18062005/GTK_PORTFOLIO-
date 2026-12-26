package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "chat_logs")
public class ChatLogEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "session_id", length = 64)
    private String sessionId;

    @Column(name = "user_message", columnDefinition = "TEXT", nullable = false)
    private String userMessage;

    @Column(name = "bot_reply", columnDefinition = "TEXT", nullable = false)
    private String botReply;

    @Column(length = 64)
    private String source;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public ChatLogEntity() {}

    public ChatLogEntity(String id, String sessionId, String userMessage, String botReply, String source, Instant createdAt) {
        this.id = id;
        this.sessionId = sessionId;
        this.userMessage = userMessage;
        this.botReply = botReply;
        this.source = source;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getSessionId() { return sessionId; }
    public String getUserMessage() { return userMessage; }
    public String getBotReply() { return botReply; }
    public String getSource() { return source; }
    public Instant getCreatedAt() { return createdAt; }
}

