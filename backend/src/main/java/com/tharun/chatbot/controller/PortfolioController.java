package com.tharun.chatbot.controller;

import com.tharun.chatbot.service.AdminAuthService;
import com.tharun.chatbot.service.PortfolioDatabaseService;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/**
 * Full Database-Backed REST API for every section of the Portfolio.
 * Public GET endpoints power the site with no-store caching (so hard refreshes always read fresh DB data).
 * Admin mutating endpoints verify the signed HMAC-SHA256 bearer token issued by /api/auth/login.
 */
@RestController
@RequestMapping("/api")
public class PortfolioController {

    private final PortfolioDatabaseService db;
    private final AdminAuthService auth;

    public PortfolioController(PortfolioDatabaseService db, AdminAuthService auth) {
        this.db = db;
        this.auth = auth;
    }

    private boolean isAuthorized(String authHeader) {
        return auth.verifyToken(authHeader);
    }

    private ResponseEntity<Map<String, Object>> unauthorized() {
        return ResponseEntity.status(401).body(Map.of(
                "error", "Unauthorized",
                "message", "Admin login session required. Please sign in again."
        ));
    }

    // ─── Full Portfolio (Single-request hydration + Import/Reset) ──────────

    @GetMapping("/portfolio")
    public ResponseEntity<Map<String, Object>> getPortfolio() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(db.getFullPortfolio());
    }

    @PutMapping("/portfolio")
    public ResponseEntity<Map<String, Object>> replacePortfolio(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> payload
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        Map<String, Object> updated = db.replaceFullPortfolio(payload);
        return ResponseEntity.ok(Map.of(
                "saved", true,
                "portfolio", updated,
                "message", "All sections saved to database and synced with AI."
        ));
    }

    @PostMapping("/portfolio/reset")
    public ResponseEntity<Map<String, Object>> resetPortfolio(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.resetToDefaults());
    }

    // ─── Profile / Hero / About / Stats / Socials / Chatbot ─────────────────

    @GetMapping("/profile")
    public ResponseEntity<Map<String, Object>> getProfile() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(db.getProfile());
    }

    @PutMapping("/profile")
    public ResponseEntity<Map<String, Object>> updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> payload
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.updateProfile(payload));
    }

    // ─── Projects (Server-Side Pagination, Filter & Search + CRUD) ──────────

    @GetMapping("/projects")
    public ResponseEntity<Map<String, Object>> getProjectsPage(
            @RequestParam(defaultValue = "") String category,
            @RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "6") int size
    ) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(db.getProjectsPage(category, search, page, size));
    }

    @PostMapping("/projects")
    public ResponseEntity<Map<String, Object>> createProject(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertProject(null, body));
    }

    @PutMapping("/projects/{id}")
    public ResponseEntity<Map<String, Object>> updateProject(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertProject(id, body));
    }

    @DeleteMapping("/projects/{id}")
    public ResponseEntity<Map<String, Object>> deleteProject(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        db.deleteProject(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ─── Additional Projects CRUD ───────────────────────────────────────────

    @GetMapping("/additional-projects")
    public ResponseEntity<List<Map<String, Object>>> getAdditionalProjects() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(db.getAdditionalProjects());
    }

    @PostMapping("/additional-projects")
    public ResponseEntity<Map<String, Object>> createAdditional(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertAdditionalProject(null, body));
    }

    @PutMapping("/additional-projects/{id}")
    public ResponseEntity<Map<String, Object>> updateAdditional(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertAdditionalProject(id, body));
    }

    @DeleteMapping("/additional-projects/{id}")
    public ResponseEntity<Map<String, Object>> deleteAdditional(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        db.deleteAdditionalProject(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ─── Skills CRUD ────────────────────────────────────────────────────────

    @GetMapping("/skills")
    public ResponseEntity<List<Map<String, Object>>> getSkills(
            @RequestParam(defaultValue = "") String category
    ) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(db.getSkills(category));
    }

    @PostMapping("/skills")
    public ResponseEntity<Map<String, Object>> createSkill(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertSkill(null, body));
    }

    @PutMapping("/skills/{id}")
    public ResponseEntity<Map<String, Object>> updateSkill(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertSkill(id, body));
    }

    @DeleteMapping("/skills/{id}")
    public ResponseEntity<Map<String, Object>> deleteSkill(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        db.deleteSkill(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ─── Experience / Education CRUD ────────────────────────────────────────

    @GetMapping("/experience")
    public ResponseEntity<List<Map<String, Object>>> getExperience() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(db.getExperience());
    }

    @PostMapping("/experience")
    public ResponseEntity<Map<String, Object>> createExperience(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertExperience(null, body));
    }

    @PutMapping("/experience/{id}")
    public ResponseEntity<Map<String, Object>> updateExperience(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertExperience(id, body));
    }

    @DeleteMapping("/experience/{id}")
    public ResponseEntity<Map<String, Object>> deleteExperience(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        db.deleteExperience(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ─── Achievements CRUD ──────────────────────────────────────────────────

    @GetMapping("/achievements")
    public ResponseEntity<List<Map<String, Object>>> getAchievements() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(db.getAchievements());
    }

    @PostMapping("/achievements")
    public ResponseEntity<Map<String, Object>> createAchievement(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertAchievement(null, body));
    }

    @PutMapping("/achievements/{id}")
    public ResponseEntity<Map<String, Object>> updateAchievement(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertAchievement(id, body));
    }

    @DeleteMapping("/achievements/{id}")
    public ResponseEntity<Map<String, Object>> deleteAchievement(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        db.deleteAchievement(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ─── Certifications CRUD ────────────────────────────────────────────────

    @GetMapping("/certifications")
    public ResponseEntity<List<Map<String, Object>>> getCertifications() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(db.getCertifications());
    }

    @PostMapping("/certifications")
    public ResponseEntity<Map<String, Object>> createCertification(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertCertification(null, body));
    }

    @PutMapping("/certifications/{id}")
    public ResponseEntity<Map<String, Object>> updateCertification(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok(db.upsertCertification(id, body));
    }

    @DeleteMapping("/certifications/{id}")
    public ResponseEntity<Map<String, Object>> deleteCertification(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        db.deleteCertification(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ─── Contact Messages (Public Submit + Paginated Admin Inbox) ───────────

    @PostMapping("/contact")
    public ResponseEntity<Map<String, Object>> submitContact(@RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(db.saveMessage(body));
    }

    @GetMapping("/messages")
    public ResponseEntity<Map<String, Object>> getMessages(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(db.getMessagesPage(page, size));
    }

    @PatchMapping("/messages/{id}/read")
    public ResponseEntity<Map<String, Object>> markRead(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody Map<String, Boolean> body
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        boolean read = body != null && Boolean.TRUE.equals(body.get("read"));
        db.markMessageRead(id, read);
        return ResponseEntity.ok(Map.of("updated", true, "read", read));
    }

    @DeleteMapping("/messages/{id}")
    public ResponseEntity<Map<String, Object>> deleteMessage(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!isAuthorized(authHeader)) return unauthorized();
        db.deleteMessage(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    @GetMapping("/db/stats")
    public ResponseEntity<Map<String, Object>> dbStats() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(Map.of(
                "databaseConnected", db.isDatabaseConnected(),
                "tables", db.getTableCounts()
        ));
    }
}
