package com.tharun.chatbot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "certifications")
public class CertificationEntity {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 160)
    private String issuer;

    @Column(name = "credential_url", length = 500)
    private String credentialUrl;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public CertificationEntity() {}

    public CertificationEntity(String id, String title, String issuer, String credentialUrl, int sortOrder) {
        this.id = id;
        this.title = title;
        this.issuer = issuer;
        this.credentialUrl = credentialUrl;
        this.sortOrder = sortOrder;
    }

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getIssuer() { return issuer; }
    public String getCredentialUrl() { return credentialUrl; }
    public int getSortOrder() { return sortOrder; }
}
