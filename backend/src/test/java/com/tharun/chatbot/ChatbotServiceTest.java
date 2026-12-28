package com.tharun.chatbot;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tharun.chatbot.model.ChatRequest;
import com.tharun.chatbot.model.ChatResponse;
import com.tharun.chatbot.rag.EmbeddingService;
import com.tharun.chatbot.rag.RagService;
import com.tharun.chatbot.rag.RetrievedChunk;
import com.tharun.chatbot.repository.ChatLogRepository;
import com.tharun.chatbot.repository.UnansweredQuestionRepository;
import com.tharun.chatbot.service.ChatbotService;
import com.tharun.chatbot.service.EmailEscalationService;
import com.tharun.chatbot.service.PortfolioDatabaseService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.mail.javamail.JavaMailSender;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ChatbotServiceTest {

    private RagService createRagService() {
        ObjectMapper mapper = new ObjectMapper();
        EmbeddingService embeddingService = new EmbeddingService(mapper);
        RagService ragService = new RagService(mapper, embeddingService);
        ragService.loadDefaultKnowledgeBase();
        return ragService;
    }

    private ChatbotService createService(RagService ragService) {
        StaticListableBeanFactory factory = new StaticListableBeanFactory();
        ObjectMapper mapper = new ObjectMapper();
        EmailEscalationService mailService = new EmailEscalationService(factory.getBeanProvider(JavaMailSender.class), mapper);
        return new ChatbotService(
                mapper,
                factory.getBeanProvider(ChatLogRepository.class),
                factory.getBeanProvider(UnansweredQuestionRepository.class),
                mailService,
                ragService,
                factory.getBeanProvider(PortfolioDatabaseService.class)
        );
    }

    @Test
    void retrievesSportsCaptaincyChunk() {
        RagService rag = createRagService();
        List<RetrievedChunk> results = rag.retrieve("Are you a kabaddi or kho kho captain?", 3);
        assertFalse(results.isEmpty());
        assertEquals("leadership-sports", results.get(0).id());
        assertTrue(results.get(0).content().toLowerCase().contains("kabaddi"));
        assertTrue(results.get(0).content().toLowerCase().contains("vvit"));
    }

    @Test
    void retrievesCodingOriginStoryChunk() {
        RagService rag = createRagService();
        List<RetrievedChunk> results = rag.retrieve("When did you start coding and what language?", 3);
        assertFalse(results.isEmpty());
        assertEquals("coding-journey", results.get(0).id());
        assertTrue(results.get(0).content().contains("C programming language"));
        assertTrue(results.get(0).content().contains("Intermediate"));
    }

    @Test
    void retrievesBalanceVaultAndMsafNetAccurately() {
        RagService rag = createRagService();
        List<RetrievedChunk> bv = rag.retrieve("Tell me about BalanceVault ledger", 2);
        assertEquals("project-balancevault", bv.get(0).id());

        List<RetrievedChunk> msaf = rag.retrieve("Explain MSAF-Net AUROC research", 2);
        assertEquals("research-msaf-net", msaf.get(0).id());
        assertTrue(msaf.get(0).content().contains("88.12%"));
    }

    @Test
    void chatResponseIncludesRetrievedRagChunks() {
        RagService rag = createRagService();
        ChatbotService service = createService(rag);

        ChatResponse res = service.handleMessage(new ChatRequest(
                "Tell me about your Kho-Kho captaincy and leadership",
                "rag-test-1",
                List.of(),
                Map.of()
        ));

        assertFalse(res.retrievedChunks().isEmpty());
        assertEquals("leadership-sports", res.retrievedChunks().get(0).id());
        assertTrue(res.reply().toLowerCase().contains("kho-kho"));
        assertFalse(service.getRecentHistory().isEmpty());
    }

    @Test
    void recordsUnansweredQuestionWhenKnowledgeBaseDoesNotMatch() {
        RagService rag = createRagService();
        ChatbotService service = createService(rag);

        ChatResponse res = service.handleMessage(new ChatRequest(
                "What is the weather on Mars tomorrow?",
                "rag-unanswered-1",
                List.of(),
                Map.of()
        ));

        assertTrue(res.unanswered(), () -> "Expected unanswered=true, topChunk=" + res.retrievedChunks());
        assertFalse(service.getUnansweredQuestions().isEmpty());
        assertEquals("pending", service.getUnansweredQuestions().get(0).status());

        service.resolveUnansweredQuestion(
                service.getUnansweredQuestions().get(0).id(),
                "I focus on software engineering rather than Martian weather.",
                "faq",
                "Mars Weather"
        );
        assertEquals("resolved", service.getUnansweredQuestions().get(0).status());
    }

    @Test
    void syncLivePortfolioRemovesDeletedAndAddsNewProjectsInRag() {
        RagService rag = createRagService();

        // Simulate Admin removing PTMS & BalanceVault and adding a brand-new project
        Map<String, Object> livePortfolio = Map.of(
                "projects", List.of(Map.of(
                        "id", "p-new-99",
                        "title", "QuantumPay Gateway",
                        "category", "Backend",
                        "year", "2026",
                        "summary", "Ultra-fast Spring Boot settlement API using Kafka.",
                        "tech", List.of("Java 21", "Spring Boot", "Kafka"),
                        "repoUrl", "https://github.com/GTK18062005/quantumpay"
                ))
        );
        rag.syncLivePortfolio(livePortfolio);

        // Deleted project BalanceVault must no longer exist in RAG
        assertTrue(rag.getAllChunks().stream().noneMatch(c -> c.title().contains("BalanceVault")));
        // New project QuantumPay Gateway must be top retrieval hit immediately
        List<RetrievedChunk> hits = rag.retrieve("Tell me about QuantumPay Gateway Kafka", 2);
        assertFalse(hits.isEmpty());
        assertEquals("live-proj-p-new-99", hits.get(0).id());
    }
}
