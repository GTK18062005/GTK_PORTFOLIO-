package com.tharun.chatbot.controller;

import com.tharun.chatbot.model.ChatLogEntry;
import com.tharun.chatbot.model.ChatRequest;
import com.tharun.chatbot.model.ChatResponse;
import com.tharun.chatbot.model.EscalationRequest;
import com.tharun.chatbot.model.UnansweredQuestionEntry;
import com.tharun.chatbot.rag.KnowledgeChunk;
import com.tharun.chatbot.rag.RagService;
import com.tharun.chatbot.rag.RetrievedChunk;
import com.tharun.chatbot.service.AdminAuthService;
import com.tharun.chatbot.service.ChatbotService;
import com.tharun.chatbot.service.EmailEscalationService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatbotService chatbotService;
    private final EmailEscalationService emailEscalationService;
    private final RagService ragService;
    private final AdminAuthService authService;

    public ChatController(
            ChatbotService chatbotService,
            EmailEscalationService emailEscalationService,
            RagService ragService,
            AdminAuthService authService
    ) {
        this.chatbotService = chatbotService;
        this.emailEscalationService = emailEscalationService;
        this.ragService = ragService;
        this.authService = authService;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> chat(@Valid @RequestBody ChatRequest request) {
        return ResponseEntity.ok(chatbotService.handleMessage(request));
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        return ResponseEntity.ok(chatbotService.getHealthSummary());
    }

    @GetMapping("/history")
    public ResponseEntity<List<ChatLogEntry>> history() {
        return ResponseEntity.ok(chatbotService.getRecentHistory());
    }

    @DeleteMapping("/history")
    public ResponseEntity<Map<String, String>> clearHistory(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        if (!authService.verifyToken(authHeader)) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        chatbotService.clearHistory();
        return ResponseEntity.ok(Map.of("status", "cleared"));
    }

    @PostMapping("/escalate")
    public ResponseEntity<Map<String, Object>> escalate(@Valid @RequestBody EscalationRequest request) {
        try {
            boolean sent = emailEscalationService.sendEscalation(request);
            return ResponseEntity.ok(Map.of(
                    "sent", sent,
                    "message", sent
                            ? "Email delivered successfully via Gmail SMTP."
                            : "SMTP is not configured on backend yet."
            ));
        } catch (Exception ex) {
            return ResponseEntity.status(502).body(Map.of(
                    "sent", false,
                    "message", "Failed to send SMTP email: " + ex.getMessage()
            ));
        }
    }

    // ─── RAG Endpoints for Postman Inspection & Runtime Ingestion ─────────

    @GetMapping("/rag/status")
    public ResponseEntity<Map<String, Object>> ragStatus() {
        return ResponseEntity.ok(ragService.getStats());
    }

    @GetMapping("/rag/chunks")
    public ResponseEntity<List<KnowledgeChunk>> ragChunks() {
        return ResponseEntity.ok(ragService.getAllChunks());
    }

    @PostMapping("/rag/search")
    public ResponseEntity<List<RetrievedChunk>> ragSearch(@RequestBody Map<String, Object> body) {
        String query = String.valueOf(body.getOrDefault("query", ""));
        int topK = body.get("topK") instanceof Number n ? n.intValue() : 4;
        return ResponseEntity.ok(ragService.retrieve(query, topK));
    }

    @PostMapping("/rag/ingest")
    @SuppressWarnings("unchecked")
    public ResponseEntity<KnowledgeChunk> ragIngest(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, Object> body
    ) {
        if (!authService.verifyToken(authHeader)) {
            return ResponseEntity.status(401).build();
        }
        String category = String.valueOf(body.getOrDefault("category", "custom"));
        String title = String.valueOf(body.getOrDefault("title", "Custom Entry"));
        String content = String.valueOf(body.getOrDefault("content", ""));
        Map<String, String> metadata = body.get("metadata") instanceof Map<?, ?> m
                ? (Map<String, String>) m
                : Map.of();
        if (content.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(ragService.addChunk(category, title, metadata, content));
    }

    @PostMapping("/rag/reindex")
    public ResponseEntity<Map<String, Object>> ragReindex(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        if (!authService.verifyToken(authHeader)) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        return ResponseEntity.ok(ragService.reindexEmbeddings());
    }

    // ─── Unanswered Questions Endpoints for Admin Dashboard ───────────────

    @GetMapping("/unanswered")
    public ResponseEntity<List<UnansweredQuestionEntry>> getUnanswered() {
        return ResponseEntity.ok(chatbotService.getUnansweredQuestions());
    }

    @PostMapping("/unanswered/{id}/resolve")
    public ResponseEntity<Map<String, Object>> resolveUnanswered(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        if (!authService.verifyToken(authHeader)) {
            return ResponseEntity.status(401).body(Map.of("resolved", false, "error", "Unauthorized"));
        }
        String answer = body != null ? body.getOrDefault("answer", "") : "";
        String category = body != null ? body.getOrDefault("category", "faq") : "faq";
        String title = body != null ? body.getOrDefault("title", "Learned FAQ Answer") : "Learned FAQ Answer";
        boolean ok = chatbotService.resolveUnansweredQuestion(id, answer, category, title);
        return ResponseEntity.ok(Map.of("resolved", ok, "trained", !answer.isBlank()));
    }

    @DeleteMapping("/unanswered/{id}")
    public ResponseEntity<Map<String, String>> deleteUnanswered(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable String id
    ) {
        if (!authService.verifyToken(authHeader)) {
            return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
        }
        chatbotService.deleteUnansweredQuestion(id);
        return ResponseEntity.ok(Map.of("status", "deleted"));
    }
}
