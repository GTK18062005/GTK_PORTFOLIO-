package com.tharun.chatbot.rag;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Service
public class EmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(EmbeddingService.class);

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${chatbot.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${chatbot.gemini.embedding-model:gemini-embedding-001}")
    private String embeddingModel;

    public EmbeddingService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(6))
                .build();
    }

    public String getModelName() {
        return embeddingModel;
    }

    public boolean isConfigured() {
        return geminiApiKey != null && !geminiApiKey.isBlank();
    }

    public double[] embed(String text) {
        if (!isConfigured() || text == null || text.isBlank()) {
            return null;
        }
        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + embeddingModel + ":embedContent";
            Map<String, Object> body = Map.of(
                    "model", "models/" + embeddingModel,
                    "content", Map.of(
                            "parts", List.of(Map.of("text", text))
                    )
            );
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", geminiApiKey)
                    .timeout(Duration.ofSeconds(10))
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                JsonNode values = objectMapper.readTree(res.body()).path("embedding").path("values");
                if (values.isArray() && !values.isEmpty()) {
                    double[] vec = new double[values.size()];
                    for (int i = 0; i < values.size(); i++) {
                        vec[i] = values.get(i).asDouble();
                    }
                    return vec;
                }
            } else {
                log.debug("Gemini embedding HTTP {} — continuing with lexical hybrid scoring", res.statusCode());
            }
        } catch (Exception ex) {
            log.debug("Gemini embedding skipped: {}", ex.getMessage());
        }
        return null;
    }

    public static double cosineSimilarity(double[] a, double[] b) {
        if (a == null || b == null || a.length != b.length || a.length == 0) {
            return 0.0;
        }
        double dot = 0.0, normA = 0.0, normB = 0.0;
        for (int i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }
        if (normA == 0.0 || normB == 0.0) return 0.0;
        return dot / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}

