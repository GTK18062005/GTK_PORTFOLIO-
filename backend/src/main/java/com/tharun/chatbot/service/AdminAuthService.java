package com.tharun.chatbot.service;

import com.tharun.chatbot.entity.AdminUserEntity;
import com.tharun.chatbot.repository.AdminUserRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Real server-side Admin Authentication backed by Supabase PostgreSQL (`admin_users`)
 * using BCrypt password hashing and HMAC-SHA256 signed bearer tokens.
 */
@Service
public class AdminAuthService {

    private static final Logger log = LoggerFactory.getLogger(AdminAuthService.class);
    private static final String ADMIN_ID = "admin-primary";
    private static final long TOKEN_TTL_SECONDS = 60L * 60L * 24L * 7L; // 7 days

    private final ObjectProvider<AdminUserRepository> repoProvider;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final AtomicReference<String> inMemoryUsername = new AtomicReference<>("admin");
    private final AtomicReference<String> inMemoryHash = new AtomicReference<>("");
    private byte[] secretKey;

    @Value("${ADMIN_USERNAME:admin}")
    private String defaultUsername;

    @Value("${ADMIN_PASSWORD:admin123}")
    private String defaultPassword;

    @Value("${ADMIN_TOKEN_SECRET:}")
    private String configuredSecret;

    public AdminAuthService(ObjectProvider<AdminUserRepository> repoProvider) {
        this.repoProvider = repoProvider;
    }

    @PostConstruct
    public void init() {
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            this.secretKey = configuredSecret.getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            this.secretKey = random;
        }
        String seedUser = (defaultUsername == null || defaultUsername.isBlank()) ? "admin" : defaultUsername.trim();
        String seedPass = (defaultPassword == null || defaultPassword.isBlank()) ? "admin123" : defaultPassword;
        String seedHash = encoder.encode(seedPass);

        inMemoryUsername.set(seedUser);
        inMemoryHash.set(seedHash);

        AdminUserRepository repo = repoProvider != null ? repoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                if (repo.count() == 0) {
                    repo.save(new AdminUserEntity(ADMIN_ID, seedUser, seedHash, Instant.now()));
                    log.info("Seeded primary admin user '{}' into Supabase admin_users (BCrypt).", seedUser);
                } else {
                    repo.findById(ADMIN_ID).ifPresent(u -> {
                        inMemoryUsername.set(u.getUsername());
                        inMemoryHash.set(u.getPasswordHash());
                    });
                }
            } catch (Exception ex) {
                log.warn("Supabase admin_users init skipped: {}", ex.getMessage());
            }
        }
    }

    public String getCurrentUsername() {
        AdminUserRepository repo = repoProvider != null ? repoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                return repo.findById(ADMIN_ID).map(AdminUserEntity::getUsername).orElse(inMemoryUsername.get());
            } catch (Exception ignored) {}
        }
        return inMemoryUsername.get();
    }

    public String authenticate(String username, String password) {
        if (username == null || password == null) return null;
        String trimmedUser = username.trim();

        String storedUser = inMemoryUsername.get();
        String storedHash = inMemoryHash.get();

        AdminUserRepository repo = repoProvider != null ? repoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                var opt = repo.findById(ADMIN_ID);
                if (opt.isPresent()) {
                    storedUser = opt.get().getUsername();
                    storedHash = opt.get().getPasswordHash();
                }
            } catch (Exception ex) {
                log.warn("Supabase admin login read failed: {}", ex.getMessage());
            }
        }

        if (storedUser.equals(trimmedUser) && encoder.matches(password, storedHash)) {
            return createToken(storedUser);
        }
        return null;
    }

    public boolean verifyToken(String bearerHeader) {
        if (bearerHeader == null || !bearerHeader.startsWith("Bearer ")) {
            return false;
        }
        String token = bearerHeader.substring(7).trim();
        String[] parts = token.split("\\.");
        if (parts.length != 2) return false;
        try {
            String expectedSig = sign(parts[0]);
            if (!expectedSig.equals(parts[1])) return false;
            String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = payload.split(":");
            if (fields.length != 2) return false;
            long exp = Long.parseLong(fields[1]);
            return Instant.now().getEpochSecond() <= exp;
        } catch (Exception e) {
            return false;
        }
    }

    public Map<String, Object> updateCredentials(String currentPassword, String newUsername, String newPassword) {
        String storedUser = inMemoryUsername.get();
        String storedHash = inMemoryHash.get();

        AdminUserRepository repo = repoProvider != null ? repoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                var opt = repo.findById(ADMIN_ID);
                if (opt.isPresent()) {
                    storedUser = opt.get().getUsername();
                    storedHash = opt.get().getPasswordHash();
                }
            } catch (Exception ex) {
                log.warn("Supabase admin read failed: {}", ex.getMessage());
            }
        }

        if (currentPassword == null || !encoder.matches(currentPassword, storedHash)) {
            return Map.of("updated", false, "message", "Current password is incorrect.");
        }
        if (newPassword == null || newPassword.length() < 4) {
            return Map.of("updated", false, "message", "New password must be at least 4 characters.");
        }
        String nextUser = (newUsername == null || newUsername.isBlank()) ? storedUser : newUsername.trim();
        String nextHash = encoder.encode(newPassword);

        inMemoryUsername.set(nextUser);
        inMemoryHash.set(nextHash);

        if (repo != null) {
            try {
                repo.save(new AdminUserEntity(ADMIN_ID, nextUser, nextHash, Instant.now()));
                log.info("Updated admin credentials in Supabase for user '{}'.", nextUser);
            } catch (Exception ex) {
                log.warn("Supabase admin update failed: {}", ex.getMessage());
                return Map.of("updated", false, "message", "Database error saving credentials.");
            }
        }
        return Map.of("updated", true, "username", nextUser, "token", createToken(nextUser));
    }

    private String createToken(String username) {
        long exp = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String payload = username + ":" + exp;
        String encoded = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return encoded + "." + sign(encoded);
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey, "HmacSHA256"));
            byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
        } catch (Exception e) {
            throw new IllegalStateException("HMAC signing failed", e);
        }
    }
}
