package com.tharun.chatbot.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tharun.chatbot.entity.AchievementEntity;
import com.tharun.chatbot.entity.AdditionalProjectEntity;
import com.tharun.chatbot.entity.CertificationEntity;
import com.tharun.chatbot.entity.ContactMessageEntity;
import com.tharun.chatbot.entity.ExperienceEntity;
import com.tharun.chatbot.entity.PortfolioStateEntity;
import com.tharun.chatbot.entity.ProjectEntity;
import com.tharun.chatbot.entity.SkillEntity;
import com.tharun.chatbot.rag.RagService;
import com.tharun.chatbot.repository.AchievementRepository;
import com.tharun.chatbot.repository.AdditionalProjectRepository;
import com.tharun.chatbot.repository.CertificationRepository;
import com.tharun.chatbot.repository.ContactMessageRepository;
import com.tharun.chatbot.repository.ExperienceRepository;
import com.tharun.chatbot.repository.PortfolioStateRepository;
import com.tharun.chatbot.repository.ProjectRepository;
import com.tharun.chatbot.repository.SkillRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicReference;

/**
 * Unified Database-Backed Portfolio CMS Service.
 * Manages all normalized Supabase PostgreSQL tables:
 *   portfolio_state (brand/hero/about/stats/techStrip/targetRoles/socials/chatbot)
 *   projects, additional_projects, skills, experience_entries,
 *   achievements, certifications, contact_messages.
 * Automatically seeds once from classpath:portfolio-seed.json if tables are empty,
 * supports server-side pagination/search/filtering, and immediately syncs RAG on every change.
 */
@Service
@SuppressWarnings("unchecked")
public class PortfolioDatabaseService {

    private static final Logger log = LoggerFactory.getLogger(PortfolioDatabaseService.class);
    private static final String PROFILE_ID = "main";

    private final ObjectMapper objectMapper;
    private final RagService ragService;
    private final ObjectProvider<PortfolioStateRepository> stateRepoProvider;
    private final ObjectProvider<ProjectRepository> projectRepoProvider;
    private final ObjectProvider<AdditionalProjectRepository> additionalRepoProvider;
    private final ObjectProvider<SkillRepository> skillRepoProvider;
    private final ObjectProvider<ExperienceRepository> expRepoProvider;
    private final ObjectProvider<AchievementRepository> achievementRepoProvider;
    private final ObjectProvider<CertificationRepository> certRepoProvider;
    private final ObjectProvider<ContactMessageRepository> messageRepoProvider;

    // Fast in-memory fallback / mirror when running without Supabase profile
    private final AtomicReference<Map<String, Object>> memProfile = new AtomicReference<>(new LinkedHashMap<>());
    private final List<Map<String, Object>> memProjects = new CopyOnWriteArrayList<>();
    private final List<Map<String, Object>> memAdditional = new CopyOnWriteArrayList<>();
    private final List<Map<String, Object>> memSkills = new CopyOnWriteArrayList<>();
    private final List<Map<String, Object>> memExperience = new CopyOnWriteArrayList<>();
    private final List<Map<String, Object>> memAchievements = new CopyOnWriteArrayList<>();
    private final List<Map<String, Object>> memCertifications = new CopyOnWriteArrayList<>();
    private final List<Map<String, Object>> memMessages = new CopyOnWriteArrayList<>();

    public PortfolioDatabaseService(
            ObjectMapper objectMapper,
            RagService ragService,
            ObjectProvider<PortfolioStateRepository> stateRepoProvider,
            ObjectProvider<ProjectRepository> projectRepoProvider,
            ObjectProvider<AdditionalProjectRepository> additionalRepoProvider,
            ObjectProvider<SkillRepository> skillRepoProvider,
            ObjectProvider<ExperienceRepository> expRepoProvider,
            ObjectProvider<AchievementRepository> achievementRepoProvider,
            ObjectProvider<CertificationRepository> certRepoProvider,
            ObjectProvider<ContactMessageRepository> messageRepoProvider
    ) {
        this.objectMapper = objectMapper;
        this.ragService = ragService;
        this.stateRepoProvider = stateRepoProvider;
        this.projectRepoProvider = projectRepoProvider;
        this.additionalRepoProvider = additionalRepoProvider;
        this.skillRepoProvider = skillRepoProvider;
        this.expRepoProvider = expRepoProvider;
        this.achievementRepoProvider = achievementRepoProvider;
        this.certRepoProvider = certRepoProvider;
        this.messageRepoProvider = messageRepoProvider;
    }

    @PostConstruct
    public void init() {
        Map<String, Object> seed = loadSeedJson();
        if (seed.isEmpty()) {
            log.warn("portfolio-seed.json could not be loaded.");
            return;
        }
        // Always populate memory mirrors with seed first
        replaceMemoryFromMap(seed);

        // Seed Supabase tables ONLY if empty (never overwrites user's saved edits!)
        if (isDatabaseConnected()) {
            try {
                seedDatabaseIfEmpty(seed);
                Map<String, Object> live = getFullPortfolio();
                ragService.syncLivePortfolio(live);
                log.info("Normalized Supabase portfolio tables ready and synced with RAG: {}", getTableCounts());
            } catch (Exception ex) {
                log.warn("Supabase portfolio bootstrap error (memory fallback active): {}", ex.getMessage());
            }
        } else {
            ragService.syncLivePortfolio(getFullPortfolio());
        }
    }

    public boolean isDatabaseConnected() {
        return projectRepoProvider != null && projectRepoProvider.getIfAvailable() != null
                && skillRepoProvider != null && skillRepoProvider.getIfAvailable() != null
                && stateRepoProvider != null && stateRepoProvider.getIfAvailable() != null;
    }

    private Map<String, Object> loadSeedJson() {
        try (InputStream in = new ClassPathResource("portfolio-seed.json").getInputStream()) {
            return objectMapper.readValue(in, new TypeReference<>() {});
        } catch (Exception ex) {
            log.error("Failed to read portfolio-seed.json: {}", ex.getMessage());
            return Map.of();
        }
    }

    private void seedDatabaseIfEmpty(Map<String, Object> seed) {
        PortfolioStateRepository stateRepo = stateRepoProvider.getIfAvailable();
        ProjectRepository projectRepo = projectRepoProvider.getIfAvailable();
        AdditionalProjectRepository addRepo = additionalRepoProvider.getIfAvailable();
        SkillRepository skillRepo = skillRepoProvider.getIfAvailable();
        ExperienceRepository expRepo = expRepoProvider.getIfAvailable();
        AchievementRepository achRepo = achievementRepoProvider.getIfAvailable();
        CertificationRepository certRepo = certRepoProvider.getIfAvailable();

        if (stateRepo != null && !stateRepo.existsById(PROFILE_ID)) {
            saveProfileInternal(extractProfileSections(seed));
        }
        if (projectRepo != null && projectRepo.count() == 0 && seed.get("projects") instanceof List<?> list) {
            int i = 0;
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    projectRepo.save(toProjectEntity((Map<String, Object>) m, i++));
                }
            }
        }
        if (addRepo != null && addRepo.count() == 0 && seed.get("additionalProjects") instanceof List<?> list) {
            int i = 0;
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    addRepo.save(toAdditionalEntity((Map<String, Object>) m, i++));
                }
            }
        }
        if (skillRepo != null && skillRepo.count() == 0 && seed.get("skills") instanceof List<?> list) {
            int i = 0;
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    skillRepo.save(toSkillEntity((Map<String, Object>) m, i++));
                }
            }
        }
        if (expRepo != null && expRepo.count() == 0 && seed.get("experience") instanceof List<?> list) {
            int i = 0;
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    expRepo.save(toExperienceEntity((Map<String, Object>) m, i++));
                }
            }
        }
        if (achRepo != null && achRepo.count() == 0 && seed.get("achievements") instanceof List<?> list) {
            int i = 0;
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    achRepo.save(toAchievementEntity((Map<String, Object>) m, i++));
                }
            }
        }
        if (certRepo != null && certRepo.count() == 0 && seed.get("certifications") instanceof List<?> list) {
            int i = 0;
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) {
                    certRepo.save(toCertificationEntity((Map<String, Object>) m, i++));
                }
            }
        }
    }

    public Map<String, Object> getTableCounts() {
        Map<String, Object> counts = new LinkedHashMap<>();
        counts.put("projects", getProjects().size());
        counts.put("additionalProjects", getAdditionalProjects().size());
        counts.put("skills", getSkills("").size());
        counts.put("experience", getExperience().size());
        counts.put("achievements", getAchievements().size());
        counts.put("certifications", getCertifications().size());
        ContactMessageRepository msgRepo = messageRepoProvider != null ? messageRepoProvider.getIfAvailable() : null;
        counts.put("messages", msgRepo != null ? safeCount(() -> msgRepo.count()) : memMessages.size());
        counts.put("unreadMessages", msgRepo != null ? safeCount(() -> msgRepo.countByReadFalse()) : memMessages.stream().filter(m -> !Boolean.TRUE.equals(m.get("read"))).count());
        return counts;
    }

    private long safeCount(java.util.function.LongSupplier supplier) {
        try { return supplier.getAsLong(); } catch (Exception e) { return 0; }
    }

    // ─── Full Portfolio Aggregation & Atomic Replace ────────────────────────

    public Map<String, Object> getFullPortfolio() {
        Map<String, Object> result = new LinkedHashMap<>(getProfile());
        result.put("projects", getProjects());
        result.put("additionalProjects", getAdditionalProjects());
        result.put("skills", getSkills(""));
        result.put("experience", getExperience());
        result.put("achievements", getAchievements());
        result.put("certifications", getCertifications());
        return result;
    }

    public Map<String, Object> replaceFullPortfolio(Map<String, Object> payload) {
        if (payload == null || payload.isEmpty()) {
            return getFullPortfolio();
        }
        saveProfileInternal(extractProfileSections(payload));

        if (payload.get("projects") instanceof List<?> list) {
            ProjectRepository repo = projectRepoProvider != null ? projectRepoProvider.getIfAvailable() : null;
            if (repo != null) {
                repo.deleteAll();
                int i = 0;
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) {
                        repo.save(toProjectEntity((Map<String, Object>) m, i++));
                    }
                }
            }
            memProjects.clear();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) memProjects.add(normalizeProjectMap((Map<String, Object>) m));
            }
        }

        if (payload.get("additionalProjects") instanceof List<?> list) {
            AdditionalProjectRepository repo = additionalRepoProvider != null ? additionalRepoProvider.getIfAvailable() : null;
            if (repo != null) {
                repo.deleteAll();
                int i = 0;
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) repo.save(toAdditionalEntity((Map<String, Object>) m, i++));
                }
            }
            memAdditional.clear();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) memAdditional.add(new LinkedHashMap<>((Map<String, Object>) m));
            }
        }

        if (payload.get("skills") instanceof List<?> list) {
            SkillRepository repo = skillRepoProvider != null ? skillRepoProvider.getIfAvailable() : null;
            if (repo != null) {
                repo.deleteAll();
                int i = 0;
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) repo.save(toSkillEntity((Map<String, Object>) m, i++));
                }
            }
            memSkills.clear();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) memSkills.add(new LinkedHashMap<>((Map<String, Object>) m));
            }
        }

        if (payload.get("experience") instanceof List<?> list) {
            ExperienceRepository repo = expRepoProvider != null ? expRepoProvider.getIfAvailable() : null;
            if (repo != null) {
                repo.deleteAll();
                int i = 0;
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) repo.save(toExperienceEntity((Map<String, Object>) m, i++));
                }
            }
            memExperience.clear();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) memExperience.add(new LinkedHashMap<>((Map<String, Object>) m));
            }
        }

        if (payload.get("achievements") instanceof List<?> list) {
            AchievementRepository repo = achievementRepoProvider != null ? achievementRepoProvider.getIfAvailable() : null;
            if (repo != null) {
                repo.deleteAll();
                int i = 0;
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) repo.save(toAchievementEntity((Map<String, Object>) m, i++));
                }
            }
            memAchievements.clear();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) memAchievements.add(new LinkedHashMap<>((Map<String, Object>) m));
            }
        }

        if (payload.get("certifications") instanceof List<?> list) {
            CertificationRepository repo = certRepoProvider != null ? certRepoProvider.getIfAvailable() : null;
            if (repo != null) {
                repo.deleteAll();
                int i = 0;
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m) repo.save(toCertificationEntity((Map<String, Object>) m, i++));
                }
            }
            memCertifications.clear();
            for (Object item : list) {
                if (item instanceof Map<?, ?> m) memCertifications.add(new LinkedHashMap<>((Map<String, Object>) m));
            }
        }

        Map<String, Object> full = getFullPortfolio();
        ragService.syncLivePortfolio(full);
        return full;
    }

    public Map<String, Object> resetToDefaults() {
        return replaceFullPortfolio(loadSeedJson());
    }

    // ─── Profile / Hero / About / Stats / Socials / Chatbot ─────────────────

    public Map<String, Object> getProfile() {
        PortfolioStateRepository repo = stateRepoProvider != null ? stateRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                var opt = repo.findById(PROFILE_ID);
                if (opt.isPresent()) {
                    Map<String, Object> map = objectMapper.readValue(opt.get().getJsonData(), new TypeReference<>() {});
                    memProfile.set(map);
                    return map;
                }
            } catch (Exception ex) {
                log.warn("Supabase profile read failed: {}", ex.getMessage());
            }
        }
        return new LinkedHashMap<>(memProfile.get());
    }

    public Map<String, Object> updateProfile(Map<String, Object> incoming) {
        Map<String, Object> merged = new LinkedHashMap<>(getProfile());
        for (String key : List.of("brand", "hero", "about", "stats", "techStrip", "targetRoles", "socials", "chatbot")) {
            if (incoming.containsKey(key) && incoming.get(key) != null) {
                if (incoming.get(key) instanceof Map<?, ?> sub && merged.get(key) instanceof Map<?, ?> existing) {
                    Map<String, Object> subMerged = new LinkedHashMap<>((Map<String, Object>) existing);
                    subMerged.putAll((Map<String, Object>) sub);
                    merged.put(key, subMerged);
                } else {
                    merged.put(key, incoming.get(key));
                }
            }
        }
        saveProfileInternal(merged);
        ragService.syncLivePortfolio(getFullPortfolio());
        return merged;
    }

    private void saveProfileInternal(Map<String, Object> profileMap) {
        memProfile.set(new LinkedHashMap<>(profileMap));
        PortfolioStateRepository repo = stateRepoProvider != null ? stateRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                String json = objectMapper.writeValueAsString(profileMap);
                repo.save(new PortfolioStateEntity(PROFILE_ID, json, Instant.now()));
            } catch (Exception ex) {
                log.warn("Supabase profile save failed: {}", ex.getMessage());
            }
        }
    }

    private Map<String, Object> extractProfileSections(Map<String, Object> full) {
        Map<String, Object> out = new LinkedHashMap<>();
        for (String key : List.of("brand", "hero", "about", "stats", "techStrip", "targetRoles", "socials", "chatbot")) {
            if (full.containsKey(key)) {
                out.put(key, full.get(key));
            }
        }
        return out;
    }

    // ─── Projects (Full CRUD + Server-Side Pagination, Filter & Search) ─────

    public List<Map<String, Object>> getProjects() {
        ProjectRepository repo = projectRepoProvider != null ? projectRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                List<Map<String, Object>> list = repo.findAllByOrderBySortOrderAscUpdatedAtDesc()
                        .stream().map(this::fromProjectEntity).toList();
                memProjects.clear();
                memProjects.addAll(list);
                return list;
            } catch (Exception ex) {
                log.warn("Supabase projects read failed: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(memProjects);
    }

    public Map<String, Object> getProjectsPage(String category, String search, int page, int size) {
        String catFilter = (category == null || category.equalsIgnoreCase("All")) ? "" : category.trim();
        String searchFilter = search == null ? "" : search.trim();
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));

        // Gather all distinct categories for filter pills
        Set<String> allCategories = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        for (Map<String, Object> p : getProjects()) {
            String c = str(p.get("category"));
            if (!c.isBlank()) allCategories.add(c);
        }

        ProjectRepository repo = projectRepoProvider != null ? projectRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                Page<ProjectEntity> pg = repo.searchProjects(
                        catFilter,
                        searchFilter,
                        PageRequest.of(safePage, safeSize, Sort.by(Sort.Order.asc("sortOrder"), Sort.Order.desc("updatedAt")))
                );
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("content", pg.getContent().stream().map(this::fromProjectEntity).toList());
                res.put("page", pg.getNumber());
                res.put("size", pg.getSize());
                res.put("totalElements", pg.getTotalElements());
                res.put("totalPages", pg.getTotalPages());
                res.put("last", pg.isLast());
                res.put("categories", new ArrayList<>(allCategories));
                return res;
            } catch (Exception ex) {
                log.warn("Supabase project page query failed: {}", ex.getMessage());
            }
        }

        // Memory fallback pagination
        String sl = searchFilter.toLowerCase();
        List<Map<String, Object>> filtered = memProjects.stream()
                .filter(p -> catFilter.isEmpty() || catFilter.equalsIgnoreCase(str(p.get("category"))))
                .filter(p -> sl.isEmpty()
                        || str(p.get("title")).toLowerCase().contains(sl)
                        || str(p.get("summary")).toLowerCase().contains(sl)
                        || String.valueOf(p.get("tech")).toLowerCase().contains(sl))
                .toList();
        int from = Math.min(safePage * safeSize, filtered.size());
        int to = Math.min(from + safeSize, filtered.size());
        int totalPages = (int) Math.ceil((double) filtered.size() / safeSize);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("content", filtered.subList(from, to));
        res.put("page", safePage);
        res.put("size", safeSize);
        res.put("totalElements", filtered.size());
        res.put("totalPages", totalPages);
        res.put("last", safePage >= totalPages - 1 || filtered.isEmpty());
        res.put("categories", new ArrayList<>(allCategories));
        return res;
    }

    public Map<String, Object> upsertProject(String id, Map<String, Object> body) {
        Map<String, Object> normalized = normalizeProjectMap(body);
        String targetId = (id != null && !id.isBlank()) ? id : strOr(normalized.get("id"), "p-" + shortId());
        normalized.put("id", targetId);

        ProjectRepository repo = projectRepoProvider != null ? projectRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            int order = repo.findById(targetId).map(ProjectEntity::getSortOrder).orElse(0);
            ProjectEntity saved = repo.save(toProjectEntity(normalized, order));
            normalized = fromProjectEntity(saved);
        }
        String finalId = targetId;
        memProjects.removeIf(p -> finalId.equals(p.get("id")));
        memProjects.add(0, normalized);

        ragService.syncLivePortfolio(getFullPortfolio());
        return normalized;
    }

    public void deleteProject(String id) {
        ProjectRepository repo = projectRepoProvider != null ? projectRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            repo.deleteById(id);
        }
        memProjects.removeIf(p -> id.equals(p.get("id")));
        ragService.syncLivePortfolio(getFullPortfolio());
    }

    // ─── Additional Projects CRUD ───────────────────────────────────────────

    public List<Map<String, Object>> getAdditionalProjects() {
        AdditionalProjectRepository repo = additionalRepoProvider != null ? additionalRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                List<Map<String, Object>> list = repo.findAllByOrderBySortOrderAsc()
                        .stream().map(this::fromAdditionalEntity).toList();
                memAdditional.clear();
                memAdditional.addAll(list);
                return list;
            } catch (Exception ex) {
                log.warn("Supabase additional_projects read failed: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(memAdditional);
    }

    public Map<String, Object> upsertAdditionalProject(String id, Map<String, Object> body) {
        String targetId = (id != null && !id.isBlank()) ? id : strOr(body.get("id"), "ap-" + shortId());
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", targetId);
        map.put("title", str(body.get("title")));
        map.put("description", str(body.get("description")));
        map.put("tech", str(body.get("tech")));
        map.put("repoUrl", str(body.get("repoUrl")));

        AdditionalProjectRepository repo = additionalRepoProvider != null ? additionalRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            int order = repo.findById(targetId).map(AdditionalProjectEntity::getSortOrder).orElse((int) repo.count());
            repo.save(toAdditionalEntity(map, order));
        }
        memAdditional.removeIf(a -> targetId.equals(a.get("id")));
        memAdditional.add(map);
        ragService.syncLivePortfolio(getFullPortfolio());
        return map;
    }

    public void deleteAdditionalProject(String id) {
        AdditionalProjectRepository repo = additionalRepoProvider != null ? additionalRepoProvider.getIfAvailable() : null;
        if (repo != null) repo.deleteById(id);
        memAdditional.removeIf(a -> id.equals(a.get("id")));
        ragService.syncLivePortfolio(getFullPortfolio());
    }

    // ─── Skills CRUD ────────────────────────────────────────────────────────

    public List<Map<String, Object>> getSkills(String category) {
        SkillRepository repo = skillRepoProvider != null ? skillRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                List<SkillEntity> entities = (category == null || category.isBlank() || category.equalsIgnoreCase("All"))
                        ? repo.findAllByOrderBySortOrderAsc()
                        : repo.findByCategoryIgnoreCaseOrderBySortOrderAsc(category.trim());
                List<Map<String, Object>> list = entities.stream().map(this::fromSkillEntity).toList();
                if (category == null || category.isBlank() || category.equalsIgnoreCase("All")) {
                    memSkills.clear();
                    memSkills.addAll(list);
                }
                return list;
            } catch (Exception ex) {
                log.warn("Supabase skills read failed: {}", ex.getMessage());
            }
        }
        if (category != null && !category.isBlank() && !category.equalsIgnoreCase("All")) {
            return memSkills.stream().filter(s -> category.equalsIgnoreCase(str(s.get("category")))).toList();
        }
        return new ArrayList<>(memSkills);
    }

    public Map<String, Object> upsertSkill(String id, Map<String, Object> body) {
        String targetId = (id != null && !id.isBlank()) ? id : strOr(body.get("id"), "sk-" + shortId());
        int level = Math.max(10, Math.min(100, parseInt(body.get("level"), 80)));
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", targetId);
        map.put("name", str(body.get("name")));
        map.put("category", strOr(body.get("category"), "Backend & Microservices"));
        map.put("level", level);

        SkillRepository repo = skillRepoProvider != null ? skillRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            int order = repo.findById(targetId).map(SkillEntity::getSortOrder).orElse((int) repo.count());
            repo.save(toSkillEntity(map, order));
        }
        int idx = -1;
        for (int i = 0; i < memSkills.size(); i++) {
            if (targetId.equals(memSkills.get(i).get("id"))) { idx = i; break; }
        }
        if (idx >= 0) memSkills.set(idx, map); else memSkills.add(map);

        ragService.syncLivePortfolio(getFullPortfolio());
        return map;
    }

    public void deleteSkill(String id) {
        SkillRepository repo = skillRepoProvider != null ? skillRepoProvider.getIfAvailable() : null;
        if (repo != null) repo.deleteById(id);
        memSkills.removeIf(s -> id.equals(s.get("id")));
        ragService.syncLivePortfolio(getFullPortfolio());
    }

    // ─── Experience / Education CRUD ────────────────────────────────────────

    public List<Map<String, Object>> getExperience() {
        ExperienceRepository repo = expRepoProvider != null ? expRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                List<Map<String, Object>> list = repo.findAllByOrderBySortOrderAsc()
                        .stream().map(this::fromExperienceEntity).toList();
                memExperience.clear();
                memExperience.addAll(list);
                return list;
            } catch (Exception ex) {
                log.warn("Supabase experience read failed: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(memExperience);
    }

    public Map<String, Object> upsertExperience(String id, Map<String, Object> body) {
        String targetId = (id != null && !id.isBlank()) ? id : strOr(body.get("id"), "ex-" + shortId());
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", targetId);
        map.put("role", str(body.get("role")));
        map.put("company", str(body.get("company")));
        map.put("period", str(body.get("period")));
        map.put("location", str(body.get("location")));
        map.put("summary", str(body.get("summary")));
        map.put("bullets", body.get("bullets") instanceof List<?> bl ? bl : List.of());

        ExperienceRepository repo = expRepoProvider != null ? expRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            int order = repo.findById(targetId).map(ExperienceEntity::getSortOrder).orElse(0);
            repo.save(toExperienceEntity(map, order));
        }
        memExperience.removeIf(e -> targetId.equals(e.get("id")));
        memExperience.add(0, map);
        ragService.syncLivePortfolio(getFullPortfolio());
        return map;
    }

    public void deleteExperience(String id) {
        ExperienceRepository repo = expRepoProvider != null ? expRepoProvider.getIfAvailable() : null;
        if (repo != null) repo.deleteById(id);
        memExperience.removeIf(e -> id.equals(e.get("id")));
        ragService.syncLivePortfolio(getFullPortfolio());
    }

    // ─── Achievements CRUD ──────────────────────────────────────────────────

    public List<Map<String, Object>> getAchievements() {
        AchievementRepository repo = achievementRepoProvider != null ? achievementRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                List<Map<String, Object>> list = repo.findAllByOrderBySortOrderAsc()
                        .stream().map(this::fromAchievementEntity).toList();
                memAchievements.clear();
                memAchievements.addAll(list);
                return list;
            } catch (Exception ex) {
                log.warn("Supabase achievements read failed: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(memAchievements);
    }

    public Map<String, Object> upsertAchievement(String id, Map<String, Object> body) {
        String targetId = (id != null && !id.isBlank()) ? id : strOr(body.get("id"), "ac-" + shortId());
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", targetId);
        map.put("title", str(body.get("title")));
        map.put("meta", str(body.get("meta")));
        map.put("description", str(body.get("description")));

        AchievementRepository repo = achievementRepoProvider != null ? achievementRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            int order = repo.findById(targetId).map(AchievementEntity::getSortOrder).orElse((int) repo.count());
            repo.save(toAchievementEntity(map, order));
        }
        memAchievements.removeIf(a -> targetId.equals(a.get("id")));
        memAchievements.add(map);
        ragService.syncLivePortfolio(getFullPortfolio());
        return map;
    }

    public void deleteAchievement(String id) {
        AchievementRepository repo = achievementRepoProvider != null ? achievementRepoProvider.getIfAvailable() : null;
        if (repo != null) repo.deleteById(id);
        memAchievements.removeIf(a -> id.equals(a.get("id")));
        ragService.syncLivePortfolio(getFullPortfolio());
    }

    // ─── Certifications CRUD ────────────────────────────────────────────────

    public List<Map<String, Object>> getCertifications() {
        CertificationRepository repo = certRepoProvider != null ? certRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                List<Map<String, Object>> list = repo.findAllByOrderBySortOrderAsc()
                        .stream().map(this::fromCertificationEntity).toList();
                memCertifications.clear();
                memCertifications.addAll(list);
                return list;
            } catch (Exception ex) {
                log.warn("Supabase certifications read failed: {}", ex.getMessage());
            }
        }
        return new ArrayList<>(memCertifications);
    }

    public Map<String, Object> upsertCertification(String id, Map<String, Object> body) {
        String targetId = (id != null && !id.isBlank()) ? id : strOr(body.get("id"), "c-" + shortId());
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", targetId);
        map.put("title", str(body.get("title")));
        map.put("issuer", str(body.get("issuer")));
        map.put("credentialUrl", str(body.get("credentialUrl")));

        CertificationRepository repo = certRepoProvider != null ? certRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            int order = repo.findById(targetId).map(CertificationEntity::getSortOrder).orElse((int) repo.count());
            repo.save(toCertificationEntity(map, order));
        }
        memCertifications.removeIf(c -> targetId.equals(c.get("id")));
        memCertifications.add(map);
        ragService.syncLivePortfolio(getFullPortfolio());
        return map;
    }

    public void deleteCertification(String id) {
        CertificationRepository repo = certRepoProvider != null ? certRepoProvider.getIfAvailable() : null;
        if (repo != null) repo.deleteById(id);
        memCertifications.removeIf(c -> id.equals(c.get("id")));
        ragService.syncLivePortfolio(getFullPortfolio());
    }

    // ─── Contact Messages (DB + Pagination) ─────────────────────────────────

    public Map<String, Object> saveMessage(Map<String, Object> body) {
        String id = "msg-" + shortId();
        Instant now = Instant.now();
        String name = str(body.get("name"));
        String email = str(body.get("email"));
        String subject = strOr(body.get("subject"), "Portfolio Inquiry");
        String text = strOr(body.get("body"), str(body.get("message")));

        ContactMessageRepository repo = messageRepoProvider != null ? messageRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                repo.save(new ContactMessageEntity(id, name, email, subject, text, false, now));
            } catch (Exception ex) {
                log.warn("Supabase contact message save failed: {}", ex.getMessage());
            }
        }
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", id);
        map.put("name", name);
        map.put("email", email);
        map.put("subject", subject);
        map.put("body", text);
        map.put("read", false);
        map.put("createdAt", now.toString());
        memMessages.add(0, map);
        return map;
    }

    public Map<String, Object> getMessagesPage(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));

        ContactMessageRepository repo = messageRepoProvider != null ? messageRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            try {
                Page<ContactMessageEntity> pg = repo.findAllByOrderByCreatedAtDesc(PageRequest.of(safePage, safeSize));
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("content", pg.getContent().stream().map(this::fromMessageEntity).toList());
                res.put("page", pg.getNumber());
                res.put("size", pg.getSize());
                res.put("totalElements", pg.getTotalElements());
                res.put("totalPages", pg.getTotalPages());
                res.put("unreadCount", repo.countByReadFalse());
                res.put("last", pg.isLast());
                return res;
            } catch (Exception ex) {
                log.warn("Supabase messages read failed: {}", ex.getMessage());
            }
        }
        List<Map<String, Object>> sorted = memMessages.stream()
                .sorted(Comparator.comparing((Map<String, Object> m) -> str(m.get("createdAt"))).reversed())
                .toList();
        int from = Math.min(safePage * safeSize, sorted.size());
        int to = Math.min(from + safeSize, sorted.size());
        int totalPages = (int) Math.ceil((double) sorted.size() / safeSize);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("content", sorted.subList(from, to));
        res.put("page", safePage);
        res.put("size", safeSize);
        res.put("totalElements", sorted.size());
        res.put("totalPages", totalPages);
        res.put("unreadCount", sorted.stream().filter(m -> !Boolean.TRUE.equals(m.get("read"))).count());
        res.put("last", safePage >= totalPages - 1 || sorted.isEmpty());
        return res;
    }

    public void markMessageRead(String id, boolean read) {
        ContactMessageRepository repo = messageRepoProvider != null ? messageRepoProvider.getIfAvailable() : null;
        if (repo != null) {
            repo.findById(id).ifPresent(m -> {
                m.setRead(read);
                repo.save(m);
            });
        }
        for (Map<String, Object> m : memMessages) {
            if (id.equals(m.get("id"))) m.put("read", read);
        }
    }

    public void deleteMessage(String id) {
        ContactMessageRepository repo = messageRepoProvider != null ? messageRepoProvider.getIfAvailable() : null;
        if (repo != null) repo.deleteById(id);
        memMessages.removeIf(m -> id.equals(m.get("id")));
    }

    // ─── Mapping Helpers ────────────────────────────────────────────────────

    private void replaceMemoryFromMap(Map<String, Object> seed) {
        memProfile.set(extractProfileSections(seed));
        memProjects.clear();
        if (seed.get("projects") instanceof List<?> l) l.forEach(i -> memProjects.add(normalizeProjectMap((Map<String, Object>) i)));
        memAdditional.clear();
        if (seed.get("additionalProjects") instanceof List<?> l) l.forEach(i -> memAdditional.add(new LinkedHashMap<>((Map<String, Object>) i)));
        memSkills.clear();
        if (seed.get("skills") instanceof List<?> l) l.forEach(i -> memSkills.add(new LinkedHashMap<>((Map<String, Object>) i)));
        memExperience.clear();
        if (seed.get("experience") instanceof List<?> l) l.forEach(i -> memExperience.add(new LinkedHashMap<>((Map<String, Object>) i)));
        memAchievements.clear();
        if (seed.get("achievements") instanceof List<?> l) l.forEach(i -> memAchievements.add(new LinkedHashMap<>((Map<String, Object>) i)));
        memCertifications.clear();
        if (seed.get("certifications") instanceof List<?> l) l.forEach(i -> memCertifications.add(new LinkedHashMap<>((Map<String, Object>) i)));
    }

    private Map<String, Object> normalizeProjectMap(Map<String, Object> m) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", strOr(m.get("id"), "p-" + shortId()));
        out.put("title", str(m.get("title")));
        out.put("category", strOr(m.get("category"), "Backend"));
        out.put("status", str(m.get("status")));
        out.put("year", str(m.get("year")));
        out.put("featured", m.get("featured") == null || Boolean.TRUE.equals(m.get("featured")));
        out.put("summary", str(m.get("summary")));
        out.put("description", strOr(m.get("description"), str(m.get("summary"))));
        out.put("tech", m.get("tech") instanceof List<?> tl ? tl : List.of());
        out.put("metrics", str(m.get("metrics")));
        out.put("liveUrl", strOr(m.get("liveUrl"), "#"));
        out.put("repoUrl", strOr(m.get("repoUrl"), "#"));
        return out;
    }

    private ProjectEntity toProjectEntity(Map<String, Object> m, int order) {
        return new ProjectEntity(
                strOr(m.get("id"), "p-" + shortId()),
                str(m.get("title")),
                strOr(m.get("category"), "Backend"),
                str(m.get("status")),
                str(m.get("year")),
                m.get("featured") == null || Boolean.TRUE.equals(m.get("featured")),
                str(m.get("summary")),
                strOr(m.get("description"), str(m.get("summary"))),
                toJson(m.get("tech") instanceof List<?> l ? l : List.of()),
                str(m.get("metrics")),
                strOr(m.get("liveUrl"), "#"),
                strOr(m.get("repoUrl"), "#"),
                order,
                Instant.now()
        );
    }

    private Map<String, Object> fromProjectEntity(ProjectEntity e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("title", e.getTitle());
        m.put("category", e.getCategory());
        m.put("status", e.getStatus() == null ? "" : e.getStatus());
        m.put("year", e.getYear() == null ? "" : e.getYear());
        m.put("featured", e.isFeatured());
        m.put("summary", e.getSummary() == null ? "" : e.getSummary());
        m.put("description", e.getDescription() == null ? "" : e.getDescription());
        m.put("tech", fromJsonList(e.getTechJson()));
        m.put("metrics", e.getMetrics() == null ? "" : e.getMetrics());
        m.put("liveUrl", e.getLiveUrl() == null ? "#" : e.getLiveUrl());
        m.put("repoUrl", e.getRepoUrl() == null ? "#" : e.getRepoUrl());
        return m;
    }

    private AdditionalProjectEntity toAdditionalEntity(Map<String, Object> m, int order) {
        return new AdditionalProjectEntity(
                strOr(m.get("id"), "ap-" + shortId()), str(m.get("title")),
                str(m.get("description")), str(m.get("tech")), str(m.get("repoUrl")), order
        );
    }

    private Map<String, Object> fromAdditionalEntity(AdditionalProjectEntity e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("title", e.getTitle());
        m.put("description", e.getDescription() == null ? "" : e.getDescription());
        m.put("tech", e.getTech() == null ? "" : e.getTech());
        m.put("repoUrl", e.getRepoUrl() == null ? "" : e.getRepoUrl());
        return m;
    }

    private SkillEntity toSkillEntity(Map<String, Object> m, int order) {
        return new SkillEntity(
                strOr(m.get("id"), "sk-" + shortId()), str(m.get("name")),
                strOr(m.get("category"), "Backend & Microservices"),
                Math.max(10, Math.min(100, parseInt(m.get("level"), 80))), order
        );
    }

    private Map<String, Object> fromSkillEntity(SkillEntity e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("name", e.getName());
        m.put("category", e.getCategory());
        m.put("level", e.getLevel());
        return m;
    }

    private ExperienceEntity toExperienceEntity(Map<String, Object> m, int order) {
        return new ExperienceEntity(
                strOr(m.get("id"), "ex-" + shortId()), str(m.get("role")),
                str(m.get("company")), str(m.get("period")), str(m.get("location")),
                str(m.get("summary")), toJson(m.get("bullets") instanceof List<?> l ? l : List.of()), order
        );
    }

    private Map<String, Object> fromExperienceEntity(ExperienceEntity e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("role", e.getRole());
        m.put("company", e.getCompany());
        m.put("period", e.getPeriod() == null ? "" : e.getPeriod());
        m.put("location", e.getLocation() == null ? "" : e.getLocation());
        m.put("summary", e.getSummary() == null ? "" : e.getSummary());
        m.put("bullets", fromJsonList(e.getBulletsJson()));
        return m;
    }

    private AchievementEntity toAchievementEntity(Map<String, Object> m, int order) {
        return new AchievementEntity(
                strOr(m.get("id"), "ac-" + shortId()), str(m.get("title")),
                str(m.get("meta")), str(m.get("description")), order
        );
    }

    private Map<String, Object> fromAchievementEntity(AchievementEntity e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("title", e.getTitle());
        m.put("meta", e.getMeta() == null ? "" : e.getMeta());
        m.put("description", e.getDescription() == null ? "" : e.getDescription());
        return m;
    }

    private CertificationEntity toCertificationEntity(Map<String, Object> m, int order) {
        return new CertificationEntity(
                strOr(m.get("id"), "c-" + shortId()), str(m.get("title")),
                str(m.get("issuer")), str(m.get("credentialUrl")), order
        );
    }

    private Map<String, Object> fromCertificationEntity(CertificationEntity e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("title", e.getTitle());
        m.put("issuer", e.getIssuer());
        m.put("credentialUrl", e.getCredentialUrl() == null ? "" : e.getCredentialUrl());
        return m;
    }

    private Map<String, Object> fromMessageEntity(ContactMessageEntity e) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("name", e.getName());
        m.put("email", e.getEmail());
        m.put("subject", e.getSubject() == null ? "" : e.getSubject());
        m.put("body", e.getBody());
        m.put("read", e.isRead());
        m.put("createdAt", e.getCreatedAt().toString());
        return m;
    }

    private String toJson(Object value) {
        try { return objectMapper.writeValueAsString(value); } catch (Exception e) { return "[]"; }
    }

    private List<String> fromJsonList(String json) {
        if (json == null || json.isBlank()) return List.of();
        try { return objectMapper.readValue(json, new TypeReference<>() {}); } catch (Exception e) { return List.of(); }
    }

    private String str(Object o) { return o == null ? "" : String.valueOf(o).trim(); }
    private String strOr(Object o, String fallback) { String s = str(o); return s.isBlank() ? fallback : s; }
    private String shortId() { return UUID.randomUUID().toString().substring(0, 8); }
    private int parseInt(Object o, int fallback) {
        if (o instanceof Number n) return n.intValue();
        try { return Integer.parseInt(String.valueOf(o)); } catch (Exception e) { return fallback; }
    }
}
