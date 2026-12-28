package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "experience_entries")
public class ExperienceEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 180)
    private String role;

    @Column(nullable = false, length = 200)
    private String company;

    @Column(length = 80)
    private String period;

    @Column(length = 120)
    private String location;

    @Column(columnDefinition = "TEXT")
    private String summary;

    @Column(name = "bullets_json", columnDefinition = "TEXT")
    private String bulletsJson;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public ExperienceEntity() {}

    public ExperienceEntity(String id, String role, String company, String period, String location, String summary, String bulletsJson, int sortOrder) {
        this.id = id;
        this.role = role;
        this.company = company;
        this.period = period;
        this.location = location;
        this.summary = summary;
        this.bulletsJson = bulletsJson;
        this.sortOrder = sortOrder;
    }

    public String getId() { return id; }
    public String getRole() { return role; }
    public String getCompany() { return company; }
    public String getPeriod() { return period; }
    public String getLocation() { return location; }
    public String getSummary() { return summary; }
    public String getBulletsJson() { return bulletsJson; }
    public int getSortOrder() { return sortOrder; }
}
