package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "achievements")
public class AchievementEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 160)
    private String meta;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public AchievementEntity() {}

    public AchievementEntity(String id, String title, String meta, String description, int sortOrder) {
        this.id = id;
        this.title = title;
        this.meta = meta;
        this.description = description;
        this.sortOrder = sortOrder;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getMeta() { return meta; }
    public String getDescription() { return description; }
    public int getSortOrder() { return sortOrder; }
}
