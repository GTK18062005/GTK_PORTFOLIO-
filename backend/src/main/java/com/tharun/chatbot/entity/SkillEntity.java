package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "skills")
public class SkillEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(nullable = false, length = 100)
    private String category;

    @Column(nullable = false)
    private int level;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public SkillEntity() {}

    public SkillEntity(String id, String name, String category, int level, int sortOrder) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.level = level;
        this.sortOrder = sortOrder;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public int getLevel() { return level; }
    public int getSortOrder() { return sortOrder; }
}
