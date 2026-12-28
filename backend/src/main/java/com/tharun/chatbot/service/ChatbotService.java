package com.tharun.chatbot.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tharun.chatbot.entity.ChatLogEntity;
import com.tharun.chatbot.entity.UnansweredQuestionEntity;
import com.tharun.chatbot.model.ChatLogEntry;
import com.tharun.chatbot.model.ChatRequest;
import com.tharun.chatbot.model.ChatResponse;
import com.tharun.chatbot.model.UnansweredQuestionEntry;
import com.tharun.chatbot.rag.RagService;
import com.tharun.chatbot.rag.RetrievedChunk;
import com.tharun.chatbot.repository.ChatLogRepository;
import com.tharun.chatbot.repository.UnansweredQuestionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class ChatbotService {

    private static final Logger log = LoggerFactory.getLogger(ChatbotService.class);
    private static final int MAX_HISTORY_ENTRIES = 100;
    private static final int DEFAULT_TOP_K = 4;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final ObjectProvider<ChatLogRepository> chatLogRepositoryProvider;
    private final ObjectProvider<UnansweredQuestionRepository> unansweredRepositoryProvider;
    private final EmailEscalationService emailEscalationService;
    private final RagService ragService;
    private final ObjectProvider<PortfolioDatabaseService> portfolioDbProvider;
    private final Deque<ChatLogEntry> chatLogs = new ConcurrentLinkedDeque<>();
    private final Deque<UnansweredQuestionEntry> unansweredQueue = new ConcurrentLinkedDeque<>();
    private final AtomicInteger totalServed = new AtomicInteger(0);
    private final Instant startedAt = Instant.now();

    @Value("${chatbot.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${chatbot.gemini.interactions-url:https://generativelanguage.googleapis.com/v1beta/interactions}")
    private String geminiInteractionsUrl;

    @Value("${chatbot.gemini.model:gemini-3.1-flash-lite}")
    private String geminiModel;

    @Value("${chatbot.openai.api-key:}")
    private String openaiApiKey;

    @Value("${chatbot.openai.model:gpt-4o-mini}")
    private String openaiModel;

    public ChatbotService(
            ObjectMapper objectMapper,
            ObjectProvider<ChatLogRepository> chatLogRepositoryProvider,
            ObjectProvider<UnansweredQuestionRepository> unansweredRepositoryProvider,
            EmailEscalationService emailEscalationService,
            RagService ragService,
            ObjectProvider<PortfolioDatabaseService> portfolioDbProvider
    ) {
        this.objectMapper = objectMapper;
        this.chatLogRepositoryProvider = chatLogRepositoryProvider;
        this.unansweredRepositoryProvider = unansweredRepositoryProvider;
        this.emailEscalationService = emailEscalationService;
        this.ragService = ragService;
        this.portfolioDbProvider = portfolioDbProvider;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
    }

    public String getActiveProvider() {
        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            return "gemini-interactions:" + geminiModel;
        }
        if (openaiApiKey != null && !openaiApiKey.isBlank()) {
            return "openai:" + openaiModel;
        }
        return "rag-local-synthesizer";
    }

    public boolean isSupabaseActive() {
        return chatLogRepositoryProvider != null && chatLogRepositoryProvider.getIfAvailable() != null;
    }

    public Map<String, Object> getHealthSummary() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("status", "UP");
        info.put("service", "portfolio-chatbot-backend");
        info.put("provider", getActiveProvider());
        info.put("rag", ragService.getStats());
        info.put("supabaseConnected", isSupabaseActive());
        info.put("smtpConfigured", emailEscalationService != null && emailEscalationService.isSmtpConfigured());
        info.put("mailConfigured", emailEscalationService != null && emailEscalationService.isConfigured());
        info.put("mailProvider", emailEscalationService != null ? emailEscalationService.getActiveProvider() : "none");
        info.put("totalConversations", totalServed.get());
        info.put("storedLogs", getRecentHistory().size());
        info.put("unansweredCount", getUnansweredQuestions().stream().filter(u -> "pending".equals(u.status())).count());
        PortfolioDatabaseService dbService = portfolioDbProvider != null ? portfolioDbProvider.getIfAvailable() : null;
        if (dbService != null) {
            info.put("databaseTables", dbService.getTableCounts());
        }
        info.put("uptimeSeconds", Duration.between(startedAt, Instant.now()).getSeconds());
        info.put("timestamp", Instant.now().toString());
        return info;
    }

    public List<ChatLogEntry> getRecentHistory() {
        ChatLogRepository repo = chatLogRepositoryProvider != null
                ? chatLogRepositoryProvider.getIfAvailable()
                : null;
        if (repo != null) {
            try {
                return repo.findTop50ByOrderByCreatedAtDesc().stream()
                        .map(e -> new ChatLogEntry(
                                e.getId(),
                                e.getSessionId(),
                                e.getUserMessage(),
                                e.getBotReply(),
                                e.getSource(),
                                e.getCreatedAt().toString()
                        ))
                        .toList();
            } catch (Exception ex) {
                log.warn("Supabase read failed, serving in-memory logs: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(chatLogs);
    }

    public void clearHistory() {
        chatLogs.clear();
        ChatLogRepository repo = chatLogRepositoryProvider != null
                ? chatLogRepositoryProvider.getIfAvailable()
                : null;
        if (repo != null) {
            try {
                repo.deleteAll();
            } catch (Exception ex) {
                log.warn("Supabase deleteAll failed: {}", ex.getMessage());
            }
        }
    }

    // ─── Unanswered Questions Management ───────────────────────────────────

    public List<UnansweredQuestionEntry> getUnansweredQuestions() {
        UnansweredQuestionRepository repo = unansweredRepositoryProvider != null
                ? unansweredRepositoryProvider.getIfAvailable()
                : null;
        if (repo != null) {
            try {
                return repo.findTop100ByOrderByCreatedAtDesc().stream()
                        .map(e -> new UnansweredQuestionEntry(
                                e.getId(),
                                e.getSessionId(),
                                e.getQuestion(),
                                e.getBotReply(),
                                e.getTopScore(),
                                e.getStatus(),
                                e.getCreatedAt().toString()
                        ))
                        .toList();
            } catch (Exception ex) {
                log.warn("Supabase unanswered read failed: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(unansweredQueue);
    }

    public boolean resolveUnansweredQuestion(String id, String answer, String category, String title) {
        if (answer != null && !answer.isBlank()) {
            ragService.addChunk(
                    (category == null || category.isBlank()) ? "faq" : category,
                    (title == null || title.isBlank()) ? "Admin Learned Answer" : title,
                    Map.of("source", "admin-unanswered-resolution"),
                    answer.trim()
            );
        }

        boolean found = false;
        List<UnansweredQuestionEntry> updated = new ArrayList<>();
        for (UnansweredQuestionEntry item : unansweredQueue) {
            if (item.id().equals(id)) {
                found = true;
                updated.add(new UnansweredQuestionEntry(
                        item.id(), item.sessionId(), item.question(),
                        item.botReply(), item.topScore(), "resolved", item.timestamp()
                ));
            } else {
                updated.add(item);
            }
        }
        unansweredQueue.clear();
        unansweredQueue.addAll(updated);

        UnansweredQuestionRepository repo = unansweredRepositoryProvider != null
                ? unansweredRepositoryProvider.getIfAvailable()
                : null;
        if (repo != null) {
            try {
                var opt = repo.findById(id);
                if (opt.isPresent()) {
                    UnansweredQuestionEntity entity = opt.get();
                    entity.setStatus("resolved");
                    repo.save(entity);
                    found = true;
                }
            } catch (Exception ex) {
                log.warn("Supabase resolve failed: {}", ex.getMessage());
            }
        }
        return found;
    }

    public void deleteUnansweredQuestion(String id) {
        unansweredQueue.removeIf(item -> item.id().equals(id));
        UnansweredQuestionRepository repo = unansweredRepositoryProvider != null
                ? unansweredRepositoryProvider.getIfAvailable()
                : null;
        if (repo != null) {
            try {
                repo.deleteById(id);
            } catch (Exception ex) {
                log.warn("Supabase delete unanswered failed: {}", ex.getMessage());
            }
        }
    }

    private void recordUnanswered(String sessionId, String question, String botReply, double topScore) {
        String id = "uq-" + UUID.randomUUID().toString().substring(0, 8);
        Instant now = Instant.now();
        UnansweredQuestionEntry entry = new UnansweredQuestionEntry(
                id, sessionId, question, botReply, topScore, "pending", now.toString()
        );
        unansweredQueue.addFirst(entry);
        while (unansweredQueue.size() > MAX_HISTORY_ENTRIES) {
            unansweredQueue.removeLast();
        }
        UnansweredQuestionRepository repo = unansweredRepositoryProvider != null
                ? unansweredRepositoryProvider.getIfAvailable()
                : null;
        if (repo != null) {
            try {
                repo.save(new UnansweredQuestionEntity(id, sessionId, question, botReply, topScore, "pending", now));
            } catch (Exception ex) {
                log.warn("Supabase unanswered save failed: {}", ex.getMessage());
            }
        }
    }

    private boolean isUnansweredResponse(List<RetrievedChunk> retrieved, String reply) {
        double topScore = retrieved.isEmpty() ? 0.0 : retrieved.get(0).score();
        boolean isHybrid = !retrieved.isEmpty() && retrieved.get(0).matchType().contains("hybrid");
        double threshold = isHybrid ? 2.4 : 1.85;

        if (retrieved.isEmpty() || topScore < threshold) {
            return true;
        }
        if (reply == null || reply.isBlank()) {
            return true;
        }
        String lower = reply.toLowerCase();
        return lower.contains("not currently listed")
                || lower.contains("isn't currently listed")
                || lower.contains("not mentioned in my knowledge")
                || lower.contains("don't have that information")
                || lower.contains("do not have that information")
                || lower.contains("don't have information about")
                || lower.contains("do not have information about")
                || lower.contains("outside my knowledge base")
                || lower.contains("not provided in the")
                || lower.contains("not available in my knowledge");
    }

    public ChatResponse handleMessage(ChatRequest request) {
        String sessionId = (request.sessionId() == null || request.sessionId().isBlank())
                ? "sess-" + UUID.randomUUID().toString().substring(0, 8)
                : request.sessionId();

        // Step 1: Retrieve top-K grounded knowledge chunks using Hybrid RAG
        List<RetrievedChunk> retrieved = ragService.retrieve(request.message(), DEFAULT_TOP_K);
        String ragMode = retrieved.isEmpty() ? "none" : retrieved.get(0).matchType();
        double topScore = retrieved.isEmpty() ? 0.0 : retrieved.get(0).score();

        // Step 2: Instant greeting short-circuit (<5ms)
        String qTrim = request.message().toLowerCase().trim();
        if (qTrim.matches("^(hi|hello|hey|yo|good morning|good afternoon|good evening|hola)[!.?\\s]*$")) {
            String greet = "Hi! I'm **MyAI**, Tharun Kumar Gangavarapu's personal AI representative. Ask me about **BalanceVault**, the **VVIT Placement Portal**, **PTMS**, **Employee Management System**, **MSAF-Net research**, my **Kho-Kho & Kabaddi captaincy**, **how I started coding**, or **contact details**!";
            recordLog(sessionId, request.message(), greet, "greeting");
            return new ChatResponse(greet, "greeting", ragMode, false, List.of(), defaultSuggestions(), Instant.now().toString(), sessionId);
        }

        // Step 3: Check Admin custom FAQ overrides (prefer DB-stored profile customFaqs, fall back to request context)
        String customFaqAnswer = matchCustomFaq(request.message(), request.portfolioContext());
        if (customFaqAnswer == null) {
            PortfolioDatabaseService dbService = portfolioDbProvider != null ? portfolioDbProvider.getIfAvailable() : null;
            if (dbService != null) {
                Object botObj = dbService.getProfile().get("chatbot");
                if (botObj instanceof Map<?, ?> botMap) {
                    customFaqAnswer = matchCustomFaq(request.message(), Map.of("customFaqs", botMap.get("customFaqs") == null ? List.of() : botMap.get("customFaqs")));
                }
            }
        }
        if (customFaqAnswer != null) {
            recordLog(sessionId, request.message(), customFaqAnswer, "custom-faq");
            return new ChatResponse(customFaqAnswer, "custom-faq", ragMode, false, retrieved, defaultSuggestions(), Instant.now().toString(), sessionId);
        }

        // Step 4: Build strict first-person RAG system prompt
        String systemPrompt = buildRagSystemPrompt(retrieved);

        String reply = null;
        String source = "assistant";

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            reply = callGeminiInteractions(systemPrompt, request);
            if (reply != null) {
                source = "ai";
            }
        }
        if (reply == null && openaiApiKey != null && !openaiApiKey.isBlank()) {
            reply = callOpenAi(systemPrompt, request);
            if (reply != null) {
                source = "ai";
            }
        }

        boolean unanswered;
        if (reply == null) {
            unanswered = retrieved.isEmpty() || topScore < (ragMode.contains("hybrid") ? 2.4 : 1.85);
            reply = unanswered
                    ? "That detail isn't currently listed in my knowledge base. I've saved your question for Tharun so he can follow up and update my knowledge. Feel free to reach out directly at **tharunkumargangavarapu@gmail.com** or via the **Contact** form!"
                    : synthesizeFromRetrievedChunks(request.message(), retrieved);
            source = "kb";
        } else {
            unanswered = isUnansweredResponse(retrieved, reply);
        }

        if (unanswered) {
            recordUnanswered(sessionId, request.message(), reply, topScore);
        }
        recordLog(sessionId, request.message(), reply, source);

        return new ChatResponse(
                reply,
                source,
                ragMode,
                unanswered,
                retrieved,
                suggestionsForChunks(retrieved),
                Instant.now().toString(),
                sessionId
        );
    }

    private String buildRagSystemPrompt(List<RetrievedChunk> retrieved) {
        StringBuilder sb = new StringBuilder();
        sb.append("""
                You are MyAI, the public-facing Personal AI Representative for Tharun Kumar Gangavarapu.
                Follow these strict behavior rules:
                - Speak in the first person when representing Tharun (e.g., "I have worked on...", "I started coding in C...").
                - Be professional, friendly, concise, and natural.
                - For ordinary questions, reply in approximately 3–5 crisp sentences; add bullet points only when listing multiple projects/skills.
                - Use ONLY facts supported by the RETRIEVED KNOWLEDGE CHUNKS below. Never invent employment history, production deployments, awards, metrics, links, or publications.
                - Clearly distinguish planned features from implemented features, and tag MSAF-Net metrics strictly as experimental subject-level test-split results (n=51), NOT clinical validation or confirmed IEEE acceptance.
                - If a detail is missing from the retrieved chunks, say clearly: "That detail isn't currently listed in my knowledge base — I've saved your question for Tharun to review." Do not guess.

                === RETRIEVED KNOWLEDGE CHUNKS ===
                """);
        for (int i = 0; i < retrieved.size(); i++) {
            RetrievedChunk c = retrieved.get(i);
            sb.append("\n[Chunk ").append(i + 1)
                    .append(" | id=").append(c.id())
                    .append(" | category=").append(c.category())
                    .append(" | score=").append(c.score())
                    .append("]\nTitle: ").append(c.title())
                    .append("\n").append(c.content()).append("\n");
        }
        return sb.toString();
    }

    private String synthesizeFromRetrievedChunks(String query, List<RetrievedChunk> retrieved) {
        if (retrieved.isEmpty()) {
            return "That detail isn't currently listed in my knowledge base. Please feel free to reach out to me directly at **tharunkumargangavarapu@gmail.com** or via **LinkedIn**!";
        }
        RetrievedChunk top = retrieved.get(0);
        StringBuilder sb = new StringBuilder();
        sb.append("**").append(top.title()).append("**\n\n").append(top.content());
        if (retrieved.size() > 1 && retrieved.get(1).score() >= top.score() * 0.65 && top.score() > 0.5) {
            RetrievedChunk second = retrieved.get(1);
            sb.append("\n\n**Related — ").append(second.title()).append("**\n").append(second.content());
        }
        return sb.toString();
    }

    private String matchCustomFaq(String rawMessage, Map<String, Object> ctx) {
        if (ctx == null || !(ctx.get("customFaqs") instanceof List<?> faqs)) {
            return null;
        }
        String q = rawMessage.toLowerCase().trim();
        for (Object item : faqs) {
            if (item instanceof Map<?, ?> faqMap) {
                String keywords = String.valueOf(faqMap.get("keywords") == null ? "" : faqMap.get("keywords"));
                String answer = String.valueOf(faqMap.get("answer") == null ? "" : faqMap.get("answer"));
                for (String kw : keywords.split(",")) {
                    String trimmed = kw.trim().toLowerCase();
                    if (!trimmed.isEmpty() && q.contains(trimmed) && !answer.isBlank()) {
                        return answer;
                    }
                }
            }
        }
        return null;
    }

    private List<String> defaultSuggestions() {
        return List.of(
                "Tell me about BalanceVault",
                "What sports have you captained?",
                "How did you start coding?",
                "Explain MSAF-Net research"
        );
    }

    private List<String> suggestionsForChunks(List<RetrievedChunk> retrieved) {
        if (retrieved.isEmpty()) return defaultSuggestions();
        String topCat = retrieved.get(0).category();
        return switch (topCat) {
            case "leadership_sports" -> List.of("How did you start coding?", "Tell me about SIH & CodeChef", "Which project shows backend skills?");
            case "coding_journey" -> List.of("What are your technical skills?", "Tell me about BalanceVault", "What sports have you captained?");
            case "research" -> List.of("Tell me about BalanceVault", "What is your PTMS architecture?", "How can I contact you?");
            default -> List.of("Tell me about BalanceVault", "Explain MSAF-Net research", "What sports have you captained?");
        };
    }

    private void recordLog(String sessionId, String userMsg, String botReply, String source) {
        totalServed.incrementAndGet();
        String id = "log-" + UUID.randomUUID().toString().substring(0, 8);
        Instant now = Instant.now();

        chatLogs.addFirst(new ChatLogEntry(id, sessionId, userMsg, botReply, source, now.toString()));
        while (chatLogs.size() > MAX_HISTORY_ENTRIES) {
            chatLogs.removeLast();
        }

        ChatLogRepository repo = chatLogRepositoryProvider != null
                ? chatLogRepositoryProvider.getIfAvailable()
                : null;
        if (repo != null) {
            try {
                repo.save(new ChatLogEntity(id, sessionId, userMsg, botReply, source, now));
            } catch (Exception ex) {
                log.warn("Supabase write failed (kept in memory): {}", ex.getMessage());
            }
        }
    }

    private String callGeminiInteractions(String systemPrompt, ChatRequest req) {
        try {
            StringBuilder inputBuilder = new StringBuilder(systemPrompt).append("\n\n");
            if (req.history() != null && !req.history().isEmpty()) {
                inputBuilder.append("Recent conversation:\n");
                for (ChatRequest.HistoryTurn turn : req.history()) {
                    inputBuilder.append(turn.role()).append(": ").append(turn.content()).append("\n");
                }
            }
            inputBuilder.append("Visitor question: ").append(req.message());

            Map<String, Object> payload = Map.of(
                    "model", geminiModel,
                    "input", inputBuilder.toString()
            );

            HttpRequest httpReq = HttpRequest.newBuilder()
                    .uri(URI.create(geminiInteractionsUrl))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", geminiApiKey)
                    .timeout(Duration.ofSeconds(30))
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();

            HttpResponse<String> httpRes = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
            if (httpRes.statusCode() == 503) {
                log.warn("Gemini Interactions returned 503, retrying once...");
                Thread.sleep(900);
                httpRes = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
            }
            if (httpRes.statusCode() >= 200 && httpRes.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(httpRes.body());
                String extracted = extractGeminiText(root);
                if (extracted != null && !extracted.isBlank()) {
                    return extracted.trim();
                }
            } else {
                log.warn("Gemini Interactions API returned HTTP {}: {}", httpRes.statusCode(),
                        httpRes.body() == null ? "" : httpRes.body().substring(0, Math.min(200, httpRes.body().length())));
            }
        } catch (Exception ex) {
            log.warn("Gemini Interactions API call failed: {}", ex.getMessage());
        }
        return null;
    }

    private String extractGeminiText(JsonNode root) {
        JsonNode steps = root.path("interaction").path("steps");
        if (!steps.isArray()) {
            steps = root.path("steps");
        }
        if (steps.isArray()) {
            StringBuilder sb = new StringBuilder();
            for (JsonNode step : steps) {
                if ("model_output".equalsIgnoreCase(step.path("type").asText()) || step.has("content")) {
                    for (JsonNode block : step.path("content")) {
                        if ("text".equalsIgnoreCase(block.path("type").asText()) || block.has("text")) {
                            String t = block.path("text").asText("");
                            if (!t.isBlank()) {
                                if (sb.length() > 0) sb.append("\n");
                                sb.append(t);
                            }
                        }
                    }
                }
            }
            if (sb.length() > 0) return sb.toString();
        }
        JsonNode outputs = root.path("outputs");
        if (outputs.isArray()) {
            for (int i = outputs.size() - 1; i >= 0; i--) {
                String t = outputs.get(i).path("text").asText("");
                if (!t.isBlank()) return t;
            }
        }
        if (root.hasNonNull("output_text")) {
            return root.path("output_text").asText();
        }
        JsonNode candidate = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
        if (candidate.isTextual()) {
            return candidate.asText();
        }
        return null;
    }

    private String callOpenAi(String systemPrompt, ChatRequest req) {
        try {
            List<Map<String, String>> messages = new ArrayList<>();
            messages.add(Map.of("role", "system", "content", systemPrompt));
            if (req.history() != null) {
                for (ChatRequest.HistoryTurn turn : req.history()) {
                    String role = "assistant".equalsIgnoreCase(turn.role()) ? "assistant" : "user";
                    messages.add(Map.of("role", role, "content", turn.content() == null ? "" : turn.content()));
                }
            }
            messages.add(Map.of("role", "user", "content", req.message()));

            Map<String, Object> payload = Map.of(
                    "model", openaiModel,
                    "messages", messages,
                    "temperature", 0.5
            );

            HttpRequest httpReq = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.openai.com/v1/chat/completions"))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + openaiApiKey)
                    .timeout(Duration.ofSeconds(14))
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();

            HttpResponse<String> httpRes = httpClient.send(httpReq, HttpResponse.BodyHandlers.ofString());
            if (httpRes.statusCode() >= 200 && httpRes.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(httpRes.body());
                JsonNode textNode = root.path("choices").path(0).path("message").path("content");
                if (textNode.isTextual() && !textNode.asText().isBlank()) {
                    return textNode.asText().trim();
                }
            }
        } catch (Exception ex) {
            log.warn("OpenAI API call failed: {}", ex.getMessage());
        }
        return null;
    }
}
