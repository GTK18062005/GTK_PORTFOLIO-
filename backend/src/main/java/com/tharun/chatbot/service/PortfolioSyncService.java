package com.tharun.chatbot.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tharun.chatbot.entity.PortfolioStateEntity;
import com.tharun.chatbot.rag.RagService;
import com.tharun.chatbot.repository.PortfolioStateRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

@Service
public class PortfolioSyncService {

    private static final Logger log = LoggerFactory.getLogger(PortfolioSyncService.class);
    private static final String SINGLETON_ID = "main";

    private final ObjectMapper objectMapper;
    private final ObjectProvider<PortfolioStateRepository> repoProvider;
    private final RagService ragService;
    private final AtomicReference<Map<String, Object>> cachedState = new AtomicReference<>(null);
    private final AtomicReference<Instant> lastUpdated = new AtomicReference<>(null);

    public PortfolioSyncService(
            ObjectMapper objectMapper,
            ObjectProvider<PortfolioStateRepository> repoProvider,
            RagService ragService
    ) {
        this.objectMapper = objectMapper;
        this.repoProvider = repoProvider;
        this.ragService = ragService;
    }

    @PostConstruct
    public void loadFromDatabase() {
        Map<String, Object> existing = getPortfolio();
        if (existing != null && !existing.isEmpty()) {
            ragService.syncLivePortfolio(existing);
            log.info("Loaded live portfolio state from storage and synced RAG knowledge chunks.");
        }
    }

    public Map<String, Object> getPortfolio() {
        PortfolioStateRepository repo = repoProvider != null ? repoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                var opt = repo.findById(SINGLETON_ID);
                if (opt.isPresent()) {
                    PortfolioStateEntity entity = opt.get();
                    Map<String, Object> map = objectMapper.readValue(
                            entity.getJsonData(),
                            new TypeReference<>() {}
                    );
                    cachedState.set(map);
                    lastUpdated.set(entity.getUpdatedAt());
                    return map;
                }
            } catch (Exception ex) {
                log.warn("Supabase portfolio read failed, using cached state: {}", ex.getMessage());
            }
        }
        return cachedState.get();
    }

    public Instant savePortfolio(Map<String, Object> portfolioData) {
        Instant now = Instant.now();
        cachedState.set(portfolioData);
        lastUpdated.set(now);

        // Immediately sync Admin edits (added/edited/removed projects, skills, bio, etc.) into RAG
        ragService.syncLivePortfolio(portfolioData);

        PortfolioStateRepository repo = repoProvider != null ? repoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                String json = objectMapper.writeValueAsString(portfolioData);
                repo.save(new PortfolioStateEntity(SINGLETON_ID, json, now));
                log.info("Saved live portfolio state to Supabase ({} bytes).", json.length());
            } catch (Exception ex) {
                log.warn("Supabase portfolio save failed (kept in memory): {}", ex.getMessage());
            }
        }
        return now;
    }

    public Instant getLastUpdated() {
        return lastUpdated.get();
    }
}

