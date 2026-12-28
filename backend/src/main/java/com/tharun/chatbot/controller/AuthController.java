package com.tharun.chatbot.controller;

import com.tharun.chatbot.service.AdminAuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AdminAuthService authService;

    public AuthController(AdminAuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        String username = body.getOrDefault("username", "");
        String password = body.getOrDefault("password", "");
        String token = authService.authenticate(username, password);
        if (token == null) {
            return ResponseEntity.status(401).body(Map.of(
                    "authenticated", false,
                    "message", "Invalid username or password."
            ));
        }
        return ResponseEntity.ok(Map.of(
                "authenticated", true,
                "username", authService.getCurrentUsername(),
                "token", token
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        if (!authService.verifyToken(authHeader)) {
            return ResponseEntity.status(401).body(Map.of("authenticated", false));
        }
        return ResponseEntity.ok(Map.of(
                "authenticated", true,
                "username", authService.getCurrentUsername()
        ));
    }

    @PutMapping("/credentials")
    public ResponseEntity<Map<String, Object>> updateCredentials(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, String> body
    ) {
        if (!authService.verifyToken(authHeader)) {
            return ResponseEntity.status(401).body(Map.of("updated", false, "message", "Unauthorized. Please sign in again."));
        }
        Map<String, Object> result = authService.updateCredentials(
                body.get("currentPassword"),
                body.get("username"),
                body.get("newPassword")
        );
        if (!Boolean.TRUE.equals(result.get("updated"))) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }
}
