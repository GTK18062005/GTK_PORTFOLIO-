package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "portfolio_state")
public class PortfolioStateEntity {

    @Id
    @Column(length = 32)
    private String id;

    @Column(name = "json_data", columnDefinition = "TEXT", nullable = false)
    private String jsonData;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public PortfolioStateEntity() {}

    public PortfolioStateEntity(String id, String jsonData, Instant updatedAt) {
        this.id = id;
        this.jsonData = jsonData;
        this.updatedAt = updatedAt;
    }

    public String getId() { return id; }
    public String getJsonData() { return jsonData; }
    public void setJsonData(String jsonData) { this.jsonData = jsonData; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}

