package com.tharun.chatbot.rag;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Hybrid RAG Retrieval Engine:
 * - Loads independent factual chunks from classpath:rag/knowledge-base.json (and runtime ingests).
 * - Computes TF-IDF / token overlap + title & metadata boosting (sub-millisecond, offline-safe).
 * - Blends Gemini text-embedding-004 vector cosine similarity whenever embeddings are available.
 */
@Service
public class RagService {

    private static final Logger log = LoggerFactory.getLogger(RagService.class);

    private static final Set<String> STOP_WORDS = Set.of(
            "the", "and", "for", "with", "that", "this", "from", "are", "was", "were", "has", "have",
            "had", "what", "which", "who", "how", "why", "when", "where", "can", "you", "your", "his",
            "her", "about", "tell", "me", "please", "does", "did", "will", "would", "could", "should",
            "into", "also", "more", "some", "any", "its", "not", "but", "all", "one", "out",
            "is", "it", "in", "on", "at", "to", "of", "by", "an", "as", "or", "if", "be", "do",
            "my", "we", "us", "no", "so", "up", "am"
    );

    private final ObjectMapper objectMapper;
    private final EmbeddingService embeddingService;
    private final List<KnowledgeChunk> chunks = new CopyOnWriteArrayList<>();

    public RagService(ObjectMapper objectMapper, EmbeddingService embeddingService) {
        this.objectMapper = objectMapper;
        this.embeddingService = embeddingService;
    }

    @PostConstruct
    public void init() {
        loadDefaultKnowledgeBase();
    }

    /**
     * Automatically warms up Gemini vector embeddings after Tomcat starts (non-blocking)
     * so Hybrid Vector + Lexical RAG is live immediately with zero manual /reindex call.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void warmUpEmbeddingsAsync() {
        if (!embeddingService.isConfigured()) {
            return;
        }
        Thread.ofVirtual().name("rag-warmup").start(() -> {
            try {
                Map<String, Object> summary = reindexEmbeddings();
                log.info("RAG vector warm-up complete: {}/{} chunks embedded with {} (mode=hybrid-vector-lexical).",
                        summary.get("embeddedChunks"), summary.get("totalChunks"), summary.get("embeddingModel"));
            } catch (Exception ex) {
                log.warn("RAG vector warm-up skipped (lexical mode active): {}", ex.getMessage());
            }
        });
    }

    public void loadDefaultKnowledgeBase() {
        try {
            ClassPathResource resource = new ClassPathResource("rag/knowledge-base.json");
            try (InputStream in = resource.getInputStream()) {
                List<Map<String, Object>> raw = objectMapper.readValue(in, new TypeReference<>() {});
                chunks.clear();
                for (Map<String, Object> item : raw) {
                    Map<String, String> meta = new LinkedHashMap<>();
                    if (item.get("metadata") instanceof Map<?, ?> m) {
                        m.forEach((k, v) -> meta.put(String.valueOf(k), String.valueOf(v)));
                    }
                    chunks.add(new KnowledgeChunk(
                            String.valueOf(item.get("id")),
                            String.valueOf(item.getOrDefault("category", "general")),
                            String.valueOf(item.getOrDefault("title", "Untitled")),
                            meta,
                            String.valueOf(item.getOrDefault("content", "")),
                            null
                    ));
                }
                log.info("RAG knowledge base loaded: {} independent factual chunks.", chunks.size());
            }
        } catch (Exception ex) {
            log.error("Failed to load rag/knowledge-base.json: {}", ex.getMessage());
        }
    }

    public KnowledgeChunk addChunk(String category, String title, Map<String, String> metadata, String content) {
        String id = "custom-" + UUID.randomUUID().toString().substring(0, 8);
        Map<String, String> meta = new LinkedHashMap<>(metadata == null ? Map.of() : metadata);
        meta.putIfAbsent("last_verified", Instant.now().toString().substring(0, 10));
        double[] vec = embeddingService.embed(title + "\n" + content);
        KnowledgeChunk chunk = new KnowledgeChunk(
                id,
                (category == null || category.isBlank()) ? "custom" : category.trim(),
                (title == null || title.isBlank()) ? "Custom Knowledge" : title.trim(),
                meta,
                content.trim(),
                vec
        );
        chunks.add(chunk);
        return chunk;
    }

    /**
     * Synchronizes live Admin CMS edits (projects added/edited/removed, skills, experience,
     * bio, contact) directly into the RAG index so the chatbot always reflects the live site.
     */
    @SuppressWarnings("unchecked")
    public void syncLivePortfolio(Map<String, Object> portfolio) {
        if (portfolio == null || portfolio.isEmpty()) {
            return;
        }
        String today = Instant.now().toString().substring(0, 10);

        // Preserve non-dynamic chunks (coding-journey, leadership-sports, certifications, achievements, custom-*)
        boolean hasProjects = portfolio.get("projects") instanceof List<?>;
        boolean hasAdditional = portfolio.get("additionalProjects") instanceof List<?>;
        boolean hasSkills = portfolio.get("skills") instanceof List<?>;
        boolean hasExp = portfolio.get("experience") instanceof List<?>;
        boolean hasAchievements = portfolio.get("achievements") instanceof List<?>;
        boolean hasCerts = portfolio.get("certifications") instanceof List<?>;
        boolean hasAbout = portfolio.get("about") instanceof Map<?, ?>;
        boolean hasSocials = portfolio.get("socials") instanceof Map<?, ?>;

        List<KnowledgeChunk> next = new ArrayList<>();
        for (KnowledgeChunk existing : chunks) {
            if (hasProjects && (existing.category().equals("project")
                    || existing.category().equals("research")
                    || existing.id().startsWith("live-proj-")
                    || existing.id().equals("faq-best-projects"))) {
                continue;
            }
            if (hasAdditional && existing.id().equals("additional-projects")) continue;
            if (hasSkills && existing.id().equals("skills-tech")) continue;
            if (hasExp && existing.id().equals("education")) continue;
            if (hasAchievements && existing.id().equals("achievements-hackathons")) continue;
            if (hasCerts && existing.id().equals("certifications")) continue;
            if (hasAbout && existing.id().equals("profile-overview")) continue;
            if ((hasSocials || hasAbout) && existing.id().equals("career-contact")) continue;
            next.add(existing);
        }

        // Rebuild dynamic profile chunk
        if (hasAbout) {
            Map<String, Object> about = (Map<String, Object>) portfolio.get("about");
            Map<String, Object> brand = portfolio.get("brand") instanceof Map<?, ?> b ? (Map<String, Object>) b : Map.of();
            Map<String, Object> hero = portfolio.get("hero") instanceof Map<?, ?> h ? (Map<String, Object>) h : Map.of();
            String fullName = String.valueOf(brand.getOrDefault("fullName", brand.getOrDefault("name", "Tharun Kumar Gangavarapu")));
            String headline = String.valueOf(hero.getOrDefault("eyebrow", "Java Backend & AI Engineer"));
            String bio = String.valueOf(about.getOrDefault("bio", ""));
            String location = String.valueOf(about.getOrDefault("location", "India"));
            next.add(new KnowledgeChunk(
                    "profile-overview",
                    "profile",
                    "Personal Profile & Professional Summary",
                    Map.of("person", fullName, "headline", headline, "location", location, "last_verified", today),
                    "My name is " + fullName + ". " + headline + ". " + bio + " Location: " + location + ".",
                    null
            ));
        }

        // Rebuild dynamic contact chunk
        if (hasSocials || hasAbout) {
            Map<String, Object> socials = hasSocials ? (Map<String, Object>) portfolio.get("socials") : Map.of();
            Map<String, Object> about = hasAbout ? (Map<String, Object>) portfolio.get("about") : Map.of();
            Map<String, Object> hero = portfolio.get("hero") instanceof Map<?, ?> h ? (Map<String, Object>) h : Map.of();
            String email = String.valueOf(socials.getOrDefault("email", about.getOrDefault("email", "")));
            String phone = String.valueOf(socials.getOrDefault("phone", about.getOrDefault("phone", "")));
            String github = String.valueOf(socials.getOrDefault("github", ""));
            String linkedin = String.valueOf(socials.getOrDefault("linkedin", ""));
            String availability = String.valueOf(hero.getOrDefault("availability", ""));
            String preferred = String.valueOf(about.getOrDefault("preferredLocations", "India, Remote"));
            next.add(new KnowledgeChunk(
                    "career-contact",
                    "career_contact",
                    "Career Interests, Work Status & Contact Details",
                    Map.of("email", email, "phone", phone, "github", github, "linkedin", linkedin, "last_verified", today),
                    "Status: " + availability + ". Preferred locations: " + preferred
                            + ". Email: " + email + (phone.isBlank() ? "" : ", Phone: " + phone)
                            + (github.isBlank() ? "" : ", GitHub: " + github)
                            + (linkedin.isBlank() ? "" : ", LinkedIn: " + linkedin) + ".",
                    null
            ));
        }

        // Rebuild dynamic skills chunk
        if (hasSkills) {
            List<?> skillList = (List<?>) portfolio.get("skills");
            Map<String, List<String>> grouped = new LinkedHashMap<>();
            for (Object item : skillList) {
                if (item instanceof Map<?, ?> sm) {
                    String cat = String.valueOf(sm.get("category") == null ? "Other" : sm.get("category"));
                    String name = String.valueOf(sm.get("name") == null ? "" : sm.get("name"));
                    if (!name.isBlank()) {
                        grouped.computeIfAbsent(cat, k -> new ArrayList<>()).add(name);
                    }
                }
            }
            StringBuilder sb = new StringBuilder();
            grouped.forEach((cat, names) -> sb.append(cat).append(": ").append(String.join(", ", names)).append(". "));
            next.add(new KnowledgeChunk(
                    "skills-tech",
                    "skills",
                    "Technical Skills",
                    Map.of("count", String.valueOf(skillList.size()), "last_verified", today),
                    sb.toString().trim(),
                    null
            ));
        }

        // Rebuild dynamic experience & education chunk
        if (hasExp) {
            List<?> expList = (List<?>) portfolio.get("experience");
            StringBuilder sb = new StringBuilder("My education and experience timeline: ");
            for (Object item : expList) {
                if (item instanceof Map<?, ?> em) {
                    sb.append(em.get("role")).append(" at ").append(em.get("company"))
                            .append(" (").append(em.get("period")).append(") — ")
                            .append(em.get("summary") == null ? "" : em.get("summary")).append(" ");
                }
            }
            next.add(new KnowledgeChunk(
                    "education",
                    "education",
                    "Education & Experience Timeline",
                    Map.of("count", String.valueOf(expList.size()), "last_verified", today),
                    sb.toString().trim(),
                    null
            ));
        }

        // Rebuild dynamic project chunks (strictly mirrors current Admin project list!)
        if (hasProjects) {
            List<?> projectList = (List<?>) portfolio.get("projects");
            List<String> titles = new ArrayList<>();
            for (Object item : projectList) {
                if (item instanceof Map<?, ?> pm) {
                    String id = String.valueOf(pm.get("id") == null ? UUID.randomUUID().toString().substring(0, 8) : pm.get("id"));
                    String title = String.valueOf(pm.get("title") == null ? "Project" : pm.get("title"));
                    String category = String.valueOf(pm.get("category") == null ? "Project" : pm.get("category"));
                    String status = String.valueOf(pm.get("status") == null ? "" : pm.get("status"));
                    String year = String.valueOf(pm.get("year") == null ? "" : pm.get("year"));
                    String summary = String.valueOf(pm.get("summary") == null ? "" : pm.get("summary"));
                    String desc = String.valueOf(pm.get("description") == null ? summary : pm.get("description"));
                    String metrics = String.valueOf(pm.get("metrics") == null ? "" : pm.get("metrics"));
                    String repoUrl = String.valueOf(pm.get("repoUrl") == null ? "" : pm.get("repoUrl"));
                    String techStr = pm.get("tech") instanceof List<?> tl
                            ? String.join(", ", tl.stream().map(String::valueOf).toList())
                            : String.valueOf(pm.get("tech") == null ? "" : pm.get("tech"));

                    titles.add(title);
                    boolean isResearch = category.toLowerCase().contains("deep learning")
                            || category.toLowerCase().contains("research")
                            || title.toLowerCase().contains("msaf-net");

                    StringBuilder content = new StringBuilder();
                    content.append(title).append(" (").append(category);
                    if (!year.isBlank()) content.append(", ").append(year);
                    if (!status.isBlank()) content.append(" — ").append(status);
                    content.append("): ").append(desc.isBlank() ? summary : desc);
                    if (!techStr.isBlank()) content.append(" Stack: ").append(techStr).append(".");
                    if (!metrics.isBlank()) content.append(" Highlights: ").append(metrics).append(".");
                    if (!repoUrl.isBlank() && !repoUrl.equals("#")) content.append(" GitHub: ").append(repoUrl);

                    Map<String, String> meta = new LinkedHashMap<>();
                    meta.put("project_name", title);
                    meta.put("technology_stack", techStr);
                    if (!repoUrl.isBlank()) meta.put("repository_url", repoUrl);
                    meta.put("last_verified", today);

                    next.add(new KnowledgeChunk(
                            "live-proj-" + id,
                            isResearch ? "research" : "project",
                            title,
                            meta,
                            content.toString(),
                            null
                    ));
                }
            }
            if (!titles.isEmpty()) {
                next.add(new KnowledgeChunk(
                        "faq-best-projects",
                        "faq",
                        "Current Portfolio Projects Summary",
                        Map.of("count", String.valueOf(titles.size()), "last_verified", today),
                        "I currently showcase " + titles.size() + " projects on my portfolio: " + String.join(", ", titles) + ".",
                        null
                ));
            }
        }

        if (hasAdditional) {
            List<?> list = (List<?>) portfolio.get("additionalProjects");
            StringBuilder sb = new StringBuilder("Additional projects and explorations: ");
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    sb.append(m.get("title")).append(" (").append(m.get("tech") == null ? "" : m.get("tech"))
                            .append(") — ").append(m.get("description") == null ? "" : m.get("description")).append(". ");
                }
            }
            next.add(new KnowledgeChunk(
                    "additional-projects",
                    "additional_projects",
                    "Other GitHub Repositories & Smaller Projects",
                    Map.of("count", String.valueOf(list.size()), "last_verified", today),
                    sb.toString().trim(),
                    null
            ));
        }

        if (hasAchievements) {
            List<?> list = (List<?>) portfolio.get("achievements");
            StringBuilder sb = new StringBuilder("Key achievements and leadership: ");
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    sb.append(m.get("title")).append(" (").append(m.get("meta") == null ? "" : m.get("meta"))
                            .append(") — ").append(m.get("description") == null ? "" : m.get("description")).append(". ");
                }
            }
            next.add(new KnowledgeChunk(
                    "achievements-hackathons",
                    "achievements",
                    "Achievements, Hackathons & Leadership",
                    Map.of("count", String.valueOf(list.size()), "last_verified", today),
                    sb.toString().trim(),
                    null
            ));
        }

        if (hasCerts) {
            List<?> list = (List<?>) portfolio.get("certifications");
            List<String> items = new ArrayList<>();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    items.add(m.get("title") + " (" + m.get("issuer") + ")");
                }
            }
            next.add(new KnowledgeChunk(
                    "certifications",
                    "certifications",
                    "Certifications",
                    Map.of("count", String.valueOf(list.size()), "last_verified", today),
                    "My documented certifications include: " + String.join(", ", items) + ".",
                    null
            ));
        }

        chunks.clear();
        chunks.addAll(next);
        log.info("Synced live portfolio into RAG: {} active chunks.", chunks.size());

        // Async re-embed only un-embedded chunks in background so HTTP save stays snappy
        if (embeddingService.isConfigured()) {
            Thread.ofVirtual().name("rag-live-sync").start(() -> {
                List<KnowledgeChunk> updated = new ArrayList<>(chunks.size());
                for (KnowledgeChunk c : chunks) {
                    if (c.embedding() == null) {
                        double[] vec = embeddingService.embed(c.title() + "\n" + c.content());
                        updated.add(vec != null ? c.withEmbedding(vec) : c);
                    } else {
                        updated.add(c);
                    }
                }
                chunks.clear();
                chunks.addAll(updated);
            });
        }
    }

    public Map<String, Object> reindexEmbeddings() {
        int embedded = 0;
        int failed = 0;
        List<KnowledgeChunk> updated = new ArrayList<>(chunks.size());
        for (KnowledgeChunk chunk : chunks) {
            double[] vec = embeddingService.embed(chunk.title() + "\n" + chunk.content());
            if (vec != null) {
                embedded++;
                updated.add(chunk.withEmbedding(vec));
            } else {
                failed++;
                updated.add(chunk);
            }
        }
        chunks.clear();
        chunks.addAll(updated);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalChunks", chunks.size());
        summary.put("embeddedChunks", embedded);
        summary.put("failedChunks", failed);
        summary.put("embeddingModel", embeddingService.getModelName());
        return summary;
    }

    public List<KnowledgeChunk> getAllChunks() {
        return List.copyOf(chunks);
    }

    public Map<String, Object> getStats() {
        long embeddedCount = chunks.stream().filter(c -> c.embedding() != null).count();
        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (KnowledgeChunk c : chunks) {
            byCategory.merge(c.category(), 1L, Long::sum);
        }
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalChunks", chunks.size());
        stats.put("embeddedChunks", embeddedCount);
        stats.put("embeddingModel", embeddingService.getModelName());
        stats.put("mode", embeddedCount > 0 ? "hybrid-vector-lexical" : "lexical-tfidf");
        stats.put("categories", byCategory);
        return stats;
    }

    public List<RetrievedChunk> retrieve(String query, int topK) {
        if (query == null || query.isBlank() || chunks.isEmpty()) {
            return List.of();
        }
        int limit = Math.max(1, Math.min(topK, 8));
        Set<String> queryTokens = tokenize(query);
        String queryLower = query.toLowerCase();

        boolean hasAnyVector = chunks.stream().anyMatch(c -> c.embedding() != null);
        double[] queryVec = hasAnyVector ? embeddingService.embed(query) : null;

        // Compute document frequencies for IDF weighting
        Map<String, Integer> df = new HashMap<>();
        List<List<String>> docTokenLists = new ArrayList<>(chunks.size());
        for (KnowledgeChunk c : chunks) {
            List<String> tokens = tokenizeList(c.title() + " " + c.category() + " " + c.content() + " " + String.join(" ", c.metadata().values()));
            docTokenLists.add(tokens);
            for (String t : new HashSet<>(tokens)) {
                df.merge(t, 1, Integer::sum);
            }
        }
        int totalDocs = chunks.size();

        List<RetrievedChunk> scored = new ArrayList<>(totalDocs);
        for (int i = 0; i < totalDocs; i++) {
            KnowledgeChunk c = chunks.get(i);
            List<String> docTokens = docTokenLists.get(i);
            double lexical = computeTfIdfScore(queryTokens, docTokens, df, totalDocs);

            // Title, metadata & domain keyword boosts for sharp retrieval accuracy
            String titleLower = c.title().toLowerCase();
            String metaLower = String.join(" ", c.metadata().values()).toLowerCase();
            for (String qt : queryTokens) {
                if (titleLower.contains(qt)) lexical += 0.55;
                if (metaLower.contains(qt)) lexical += 0.25;
                if (c.category().toLowerCase().contains(qt)) lexical += 0.2;
            }
            // Specific phrase boosts
            if (queryLower.contains("balancevault") || queryLower.contains("ledger")) {
                if (c.id().equals("project-balancevault")) lexical += 1.4;
            }
            if (queryLower.contains("placement") || queryLower.contains("alumni")) {
                if (c.id().equals("project-vvit-placement")) lexical += 1.4;
            }
            if (queryLower.contains("kho") || queryLower.contains("kabaddi") || queryLower.contains("kabbadi")
                    || queryLower.contains("captain") || queryLower.contains("sport")) {
                if (c.id().equals("leadership-sports")) lexical += 1.6;
            }
            if (queryLower.contains("start") && queryLower.contains("cod")
                    || queryLower.contains("c language") || queryLower.contains("quick learner")
                    || queryLower.contains("before btech") || queryLower.contains("intermediate")) {
                if (c.id().equals("coding-journey")) lexical += 1.6;
            }
            if (queryLower.contains("msaf") || queryLower.contains("alzheimer") || queryLower.contains("ieee")
                    || queryLower.contains("mri") || queryLower.contains("research") || queryLower.contains("auroc")) {
                if (c.id().equals("research-msaf-net")) lexical += 1.5;
            }
            if (queryLower.contains("ptms") || queryLower.contains("eureka") || queryLower.contains("openfeign")) {
                if (c.id().equals("project-ptms")) lexical += 1.5;
            }
            if (queryLower.contains("employee") || queryLower.contains("ems") || queryLower.contains("parking")) {
                if (c.id().equals("project-ems")) lexical += 1.4;
            }
            if (queryLower.contains("excel") || queryLower.contains("automation")) {
                if (c.id().equals("project-excel-automation")) lexical += 1.4;
            }
            if (queryLower.contains("sketch") || queryLower.contains("opencv")) {
                if (c.id().equals("project-sketch-converter")) lexical += 1.4;
            }
            if (queryLower.contains("certif") || queryLower.contains("nptel") || queryLower.contains("codetantra")) {
                if (c.id().equals("certifications")) lexical += 1.4;
            }
            if (queryLower.contains("codechef") || queryLower.contains("smart coder") || queryLower.contains("rank")
                    || queryLower.contains("sih") || queryLower.contains("hackathon")) {
                if (c.id().equals("achievements-hackathons")) lexical += 1.4;
            }
            if (queryLower.contains("contact") || queryLower.contains("email") || queryLower.contains("phone")
                    || queryLower.contains("linkedin") || queryLower.contains("hire") || queryLower.contains("location")) {
                if (c.id().equals("career-contact")) lexical += 1.4;
            }

            double finalScore = lexical;
            String matchType = "lexical-tfidf";
            if (queryVec != null && c.embedding() != null) {
                double vecSim = Math.max(0.0, EmbeddingService.cosineSimilarity(queryVec, c.embedding()));
                finalScore = (vecSim * 2.2) + lexical;
                matchType = "hybrid-vector+lexical";
            }

            scored.add(new RetrievedChunk(
                    c.id(),
                    c.category(),
                    c.title(),
                    Math.round(finalScore * 1000.0) / 1000.0,
                    matchType,
                    c.metadata(),
                    c.content()
            ));
        }

        scored.sort(Comparator.comparingDouble(RetrievedChunk::score).reversed());

        List<RetrievedChunk> results = new ArrayList<>();
        for (RetrievedChunk rc : scored) {
            if (rc.score() > 0.0) {
                results.add(rc);
            }
            if (results.size() >= limit) break;
        }
        // Always return at least the profile overview chunk for broad queries
        if (results.isEmpty() && !scored.isEmpty()) {
            results.add(scored.get(0));
            KnowledgeChunk profile = chunks.stream().filter(c -> c.id().equals("profile-overview")).findFirst().orElse(null);
            if (profile != null && results.stream().noneMatch(r -> r.id().equals(profile.id()))) {
                results.add(new RetrievedChunk(profile.id(), profile.category(), profile.title(), 0.1, "default-grounding", profile.metadata(), profile.content()));
            }
        }
        return results;
    }

    private double computeTfIdfScore(Set<String> queryTokens, List<String> docTokens, Map<String, Integer> df, int totalDocs) {
        if (queryTokens.isEmpty() || docTokens.isEmpty()) return 0.0;
        Map<String, Integer> tf = new HashMap<>();
        for (String t : docTokens) {
            tf.merge(t, 1, Integer::sum);
        }
        double score = 0.0;
        for (String qt : queryTokens) {
            int freq = tf.getOrDefault(qt, 0);
            if (freq == 0) {
                // Prefix match for simple stemming (e.g., "certif" / "captaincy" / "captaining")
                for (String dt : tf.keySet()) {
                    if (qt.length() >= 4 && dt.length() >= 4 && (dt.startsWith(qt) || qt.startsWith(dt))) {
                        freq = tf.get(dt);
                        break;
                    }
                }
            }
            if (freq > 0) {
                double idf = Math.log((totalDocs + 1.0) / (df.getOrDefault(qt, 1) + 0.5)) + 1.0;
                score += (1.0 + Math.log(freq)) * idf * 0.25;
            }
        }
        return score;
    }

    private Set<String> tokenize(String text) {
        return new HashSet<>(tokenizeList(text));
    }

    private List<String> tokenizeList(String text) {
        if (text == null) return List.of();
        return Arrays.stream(text.toLowerCase().replaceAll("[^a-z0-9]+", " ").split("\\s+"))
                .filter(t -> t.length() >= 2 && !STOP_WORDS.contains(t))
                .toList();
    }
}

