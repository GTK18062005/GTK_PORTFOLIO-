package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "additional_projects")
public class AdditionalProjectEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 160)
    private String tech;

    @Column(name = "repo_url", length = 500)
    private String repoUrl;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public AdditionalProjectEntity() {}

    public AdditionalProjectEntity(String id, String title, String description, String tech, String repoUrl, int sortOrder) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.tech = tech;
        this.repoUrl = repoUrl;
        this.sortOrder = sortOrder;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getTech() { return tech; }
    public String getRepoUrl() { return repoUrl; }
    public int getSortOrder() { return sortOrder; }
}
