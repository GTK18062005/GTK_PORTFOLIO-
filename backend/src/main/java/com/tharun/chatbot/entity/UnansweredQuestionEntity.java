package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "unanswered_questions")
public class UnansweredQuestionEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(name = "session_id", length = 64)
    private String sessionId;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String question;

    @Column(name = "bot_reply", columnDefinition = "TEXT")
    private String botReply;

    @Column(name = "top_score")
    private double topScore;

    @Column(length = 24, nullable = false)
    private String status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public UnansweredQuestionEntity() {}

    public UnansweredQuestionEntity(
            String id,
            String sessionId,
            String question,
            String botReply,
            double topScore,
            String status,
            Instant createdAt
    ) {
        this.id = id;
        this.sessionId = sessionId;
        this.question = question;
        this.botReply = botReply;
        this.topScore = topScore;
        this.status = status;
        this.createdAt = createdAt;
    }

    public String getId() { return id; }
    public String getSessionId() { return sessionId; }
    public String getQuestion() { return question; }
    public String getBotReply() { return botReply; }
    public double getTopScore() { return topScore; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}

