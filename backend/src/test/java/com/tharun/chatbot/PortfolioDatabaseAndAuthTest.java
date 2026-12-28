package com.tharun.chatbot;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tharun.chatbot.rag.EmbeddingService;
import com.tharun.chatbot.rag.RagService;
import com.tharun.chatbot.repository.AchievementRepository;
import com.tharun.chatbot.repository.AdditionalProjectRepository;
import com.tharun.chatbot.repository.AdminUserRepository;
import com.tharun.chatbot.repository.CertificationRepository;
import com.tharun.chatbot.repository.ContactMessageRepository;
import com.tharun.chatbot.repository.ExperienceRepository;
import com.tharun.chatbot.repository.PortfolioStateRepository;
import com.tharun.chatbot.repository.ProjectRepository;
import com.tharun.chatbot.repository.SkillRepository;
import com.tharun.chatbot.service.AdminAuthService;
import com.tharun.chatbot.service.PortfolioDatabaseService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PortfolioDatabaseAndAuthTest {

    @Test
    void databaseServiceSeedsPaginatesAndUpdatesSkillsAndProjectsInRag() {
        StaticListableBeanFactory factory = new StaticListableBeanFactory();
        ObjectMapper mapper = new ObjectMapper();
        RagService rag = new RagService(mapper, new EmbeddingService(mapper));
        rag.loadDefaultKnowledgeBase();

        PortfolioDatabaseService db = new PortfolioDatabaseService(
                mapper, rag,
                factory.getBeanProvider(PortfolioStateRepository.class),
                factory.getBeanProvider(ProjectRepository.class),
                factory.getBeanProvider(AdditionalProjectRepository.class),
                factory.getBeanProvider(SkillRepository.class),
                factory.getBeanProvider(ExperienceRepository.class),
                factory.getBeanProvider(AchievementRepository.class),
                factory.getBeanProvider(CertificationRepository.class),
                factory.getBeanProvider(ContactMessageRepository.class)
        );
        db.init();

        // Seed loaded 8 projects & pagination works
        Map<String, Object> page0 = db.getProjectsPage("", "", 0, 3);
        assertEquals(3, ((List<?>) page0.get("content")).size());
        assertEquals(8, page0.get("totalElements"));
        assertFalse((Boolean) page0.get("last"));

        // Skill CRUD updates both DB state and live RAG chunks
        Map<String, Object> addedSkill = db.upsertSkill(null, Map.of(
                "name", "Kubernetes EKS",
                "category", "Tools & Cloud",
                "level", 88
        ));
        assertNotNull(addedSkill.get("id"));
        assertTrue(rag.getAllChunks().stream()
                .filter(c -> c.id().equals("skills-tech"))
                .anyMatch(c -> c.content().contains("Kubernetes EKS")));

        // Deleting a project immediately removes it from pagination AND RAG
        db.deleteProject("p-bv");
        assertEquals(7, db.getProjects().size());
        assertTrue(rag.getAllChunks().stream().noneMatch(c -> c.title().contains("BalanceVault")));

        // Contact message saves and paginates
        Map<String, Object> savedMsg = db.saveMessage(Map.of(
                "name", "HR Lead",
                "email", "hr@example.com",
                "subject", "Interview",
                "body", "Let's connect!"
        ));
        Map<String, Object> msgPage = db.getMessagesPage(0, 5);
        assertEquals(1, msgPage.get("totalElements"));
        db.markMessageRead(String.valueOf(savedMsg.get("id")), true);
        assertEquals(0L, db.getMessagesPage(0, 5).get("unreadCount"));
    }

    @Test
    void adminAuthHashesPasswordsWithBcryptAndIssuesSignedTokens() {
        StaticListableBeanFactory factory = new StaticListableBeanFactory();
        AdminAuthService auth = new AdminAuthService(factory.getBeanProvider(AdminUserRepository.class));
        ReflectionTestUtils.setField(auth, "defaultUsername", "admin");
        ReflectionTestUtils.setField(auth, "defaultPassword", "secret123");
        auth.init();

        assertNull(auth.authenticate("admin", "wrong"));
        String token = auth.authenticate("admin", "secret123");
        assertNotNull(token);
        assertTrue(auth.verifyToken("Bearer " + token));
        assertFalse(auth.verifyToken("Bearer tampered.token"));

        Map<String, Object> update = auth.updateCredentials("secret123", "tharun-admin", "newpass99");
        assertEquals(true, update.get("updated"));
        assertNull(auth.authenticate("admin", "secret123"));
        assertNotNull(auth.authenticate("tharun-admin", "newpass99"));
    }
}
