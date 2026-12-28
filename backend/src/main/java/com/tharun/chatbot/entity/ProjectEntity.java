package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "projects")
public class ProjectEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(length = 120)
    private String status;

    @Column(length = 32)
    private String year;

    @Column(nullable = false)
    private boolean featured;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "tech_json", columnDefinition = "TEXT")
    private String techJson;

    @Column(length = 240)
    private String metrics;

    @Column(name = "live_url", length = 500)
    private String liveUrl;

    @Column(name = "repo_url", length = 500)
    private String repoUrl;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public ProjectEntity() {}

    public ProjectEntity(
            String id, String title, String category, String status, String year, boolean featured,
            String summary, String description, String techJson, String metrics,
            String liveUrl, String repoUrl, int sortOrder, Instant updatedAt
    ) {
        this.id = id;
        this.title = title;
        this.category = category;
        this.status = status;
        this.year = year;
        this.featured = featured;
        this.summary = summary;
        this.description = description;
        this.techJson = techJson;
        this.metrics = metrics;
        this.liveUrl = liveUrl;
        this.repoUrl = repoUrl;
        this.sortOrder = sortOrder;
        this.updatedAt = updatedAt;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getCategory() { return category; }
    public String getStatus() { return status; }
    public String getYear() { return year; }
    public boolean isFeatured() { return featured; }
    public String getSummary() { return summary; }
    public String getDescription() { return description; }
    public String getTechJson() { return techJson; }
    public String getMetrics() { return metrics; }
    public String getLiveUrl() { return liveUrl; }
    public String getRepoUrl() { return repoUrl; }
    public int getSortOrder() { return sortOrder; }
    public Instant getUpdatedAt() { return updatedAt; }
}
