import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  ACCENT_PRESETS,
  DEFAULT_PORTFOLIO,
  STORAGE_KEYS,
} from '../data/defaultPortfolio';
import {
  apiCreateAchievement,
  apiCreateAdditionalProject,
  apiCreateCertification,
  apiCreateExperience,
  apiCreateProject,
  apiCreateSkill,
  apiDeleteAchievement,
  apiDeleteAdditionalProject,
  apiDeleteCertification,
  apiDeleteExperience,
  apiDeleteMessage,
  apiDeleteProject,
  apiDeleteSkill,
  apiDeleteUnanswered,
  apiGetMessagesPage,
  apiGetPortfolio,
  apiLogin,
  apiMarkMessageRead,
  apiReplacePortfolio,
  apiResetPortfolio,
  apiResolveUnanswered,
  apiSubmitContact,
  apiUpdateAchievement,
  apiUpdateAdditionalProject,
  apiUpdateCertification,
  apiUpdateCredentials,
  apiUpdateExperience,
  apiUpdateProfile,
  apiUpdateProject,
  apiUpdateSkill,
  apiVerifyMe,
  getAuthToken,
  setAuthToken,
} from '../services/apiClient';
import { fetchUnansweredQuestions } from '../services/chatService';

const PortfolioContext = createContext(null);

const CACHE_KEY = 'tharun_portfolio_cache_v5';

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeWithDefaults(remote, apiBaseUrl) {
  return {
    ...DEFAULT_PORTFOLIO,
    ...remote,
    brand: { ...DEFAULT_PORTFOLIO.brand, ...(remote.brand || {}) },
    hero: { ...DEFAULT_PORTFOLIO.hero, ...(remote.hero || {}) },
    about: { ...DEFAULT_PORTFOLIO.about, ...(remote.about || {}) },
    socials: { ...DEFAULT_PORTFOLIO.socials, ...(remote.socials || {}) },
    chatbot: {
      ...DEFAULT_PORTFOLIO.chatbot,
      ...(remote.chatbot || {}),
      apiBaseUrl,
    },
    projects: Array.isArray(remote.projects) ? remote.projects : DEFAULT_PORTFOLIO.projects,
    additionalProjects: Array.isArray(remote.additionalProjects)
      ? remote.additionalProjects
      : DEFAULT_PORTFOLIO.additionalProjects,
    skills: Array.isArray(remote.skills) ? remote.skills : DEFAULT_PORTFOLIO.skills,
    experience: Array.isArray(remote.experience) ? remote.experience : DEFAULT_PORTFOLIO.experience,
    achievements: Array.isArray(remote.achievements)
      ? remote.achievements
      : DEFAULT_PORTFOLIO.achievements,
    certifications: Array.isArray(remote.certifications)
      ? remote.certifications
      : DEFAULT_PORTFOLIO.certifications,
  };
}

export function PortfolioProvider({ children }) {
  const apiBaseUrl = (
    import.meta.env.VITE_API_BASE_URL ||
    DEFAULT_PORTFOLIO.chatbot.apiBaseUrl ||
    'https://gtk-portfolio.onrender.com'
  ).replace(/\/$/, '');

  const [portfolio, setPortfolio] = useState(() => {
    const cached = readCache();
    return cached ? mergeWithDefaults(cached, apiBaseUrl) : mergeWithDefaults(DEFAULT_PORTFOLIO, apiBaseUrl);
  });

  const [isLoadingPortfolio, setIsLoadingPortfolio] = useState(true);
  const [syncStatus, setSyncStatus] = useState('connecting'); // 'connecting' | 'synced' | 'saving' | 'error'
  const [syncError, setSyncError] = useState('');

  // Admin-fetched DB collections
  const [messagesPage, setMessagesPage] = useState({
    content: [],
    page: 0,
    totalPages: 0,
    totalElements: 0,
    unreadCount: 0,
    last: true,
  });
  const [unansweredQuestions, setUnansweredQuestions] = useState([]);
  const [localChatLogs, setLocalChatLogs] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.localChatLog);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Real server-verified Admin auth state
  const [adminUsername, setAdminUsername] = useState('');
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const refreshPortfolioFromDb = useCallback(async () => {
    setSyncStatus('connecting');
    setSyncError('');
    const res = await apiGetPortfolio(apiBaseUrl);
    setIsLoadingPortfolio(false);
    if (res.ok && res.data) {
      const merged = mergeWithDefaults(res.data, apiBaseUrl);
      setPortfolio(merged);
      writeCache(merged);
      setSyncStatus('synced');
      return { ok: true, data: merged };
    }
    setSyncStatus('error');
    setSyncError(res.error || 'Could not reach database API.');
    return { ok: false, error: res.error };
  }, [apiBaseUrl]);

  // Initial DB hydration (DB is single source of truth — works identically across ALL browsers/accounts!)
  useEffect(() => {
    refreshPortfolioFromDb();
  }, [refreshPortfolioFromDb]);

  // Verify existing admin session token on mount
  useEffect(() => {
    if (!getAuthToken()) return;
    apiVerifyMe(apiBaseUrl).then((res) => {
      if (res.ok && res.data?.authenticated) {
        setIsAdminAuthenticated(true);
        setAdminUsername(res.data.username || 'admin');
      } else {
        setAuthToken('');
        setIsAdminAuthenticated(false);
      }
    });
  }, [apiBaseUrl]);

  // Sync CSS accent variables & page title
  useEffect(() => {
    const preset =
      ACCENT_PRESETS.find((p) => p.id === portfolio.brand.accentId) || ACCENT_PRESETS[0];
    const root = document.documentElement;
    root.style.setProperty('--accent', preset.accent);
    root.style.setProperty('--accent-bright', preset.bright);
    root.style.setProperty('--accent-deep', preset.deep);
    root.style.setProperty('--accent-rgb', preset.rgb);
    document.title = `${portfolio.brand.name} — ${portfolio.hero.eyebrow}`;
  }, [portfolio.brand.accentId, portfolio.brand.name, portfolio.hero.eyebrow]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.localChatLog, JSON.stringify(localChatLogs.slice(0, 60)));
    } catch {
      // Ignore storage errors
    }
  }, [localChatLogs]);

  // ─── Admin Auth (Supabase BCrypt + HMAC token) ────────────────────────────
  const loginAdmin = useCallback(
    async (username, password) => {
      const res = await apiLogin(apiBaseUrl, username, password);
      if (res.ok && res.data?.token) {
        setAuthToken(res.data.token);
        setIsAdminAuthenticated(true);
        setAdminUsername(res.data.username || username.trim());
        return { ok: true };
      }
      return { ok: false, error: res.error || 'Invalid username or password.' };
    },
    [apiBaseUrl]
  );

  const logoutAdmin = useCallback(() => {
    setAuthToken('');
    setIsAdminAuthenticated(false);
    setAdminUsername('');
  }, []);

  const updateAdminCredentialsDb = useCallback(
    async (currentPassword, username, newPassword) => {
      const res = await apiUpdateCredentials(apiBaseUrl, currentPassword, username, newPassword);
      if (res.ok && res.data?.updated) {
        if (res.data.token) setAuthToken(res.data.token);
        setAdminUsername(res.data.username || username);
        return { ok: true, username: res.data.username || username };
      }
      return { ok: false, error: res.error || 'Failed to update credentials.' };
    },
    [apiBaseUrl]
  );

  // Helper wrapping every DB write with honest status + automatic cache refresh
  const runDbWrite = useCallback(async (apiPromiseFn, onSuccess) => {
    setSyncStatus('saving');
    setSyncError('');
    const res = await apiPromiseFn();
    if (!res.ok) {
      setSyncStatus('error');
      setSyncError(res.error || 'Database write failed.');
      if (res.status === 401) {
        setAuthToken('');
        setIsAdminAuthenticated(false);
      }
      return { ok: false, error: res.error || 'Database write failed.', status: res.status };
    }
    onSuccess?.(res.data);
    setSyncStatus('synced');
    return { ok: true, data: res.data };
  }, []);

  const applyLocalAndCache = useCallback((updater) => {
    setPortfolio((prev) => {
      const next = updater(prev);
      writeCache(next);
      return next;
    });
  }, []);

  // ─── Profile / Hero / About / Stats / Socials / Chatbot ───────────────────
  const saveProfileToDb = useCallback(
    (sectionPayload) =>
      runDbWrite(
        () => apiUpdateProfile(apiBaseUrl, sectionPayload),
        (savedProfile) => {
          if (savedProfile) {
            applyLocalAndCache((prev) => ({
              ...prev,
              ...savedProfile,
              chatbot: { ...prev.chatbot, ...(savedProfile.chatbot || {}), apiBaseUrl },
            }));
          }
        }
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  // ─── Projects CRUD ────────────────────────────────────────────────────────
  const createProjectDb = useCallback(
    (payload) =>
      runDbWrite(
        () => apiCreateProject(apiBaseUrl, payload),
        (saved) => applyLocalAndCache((prev) => ({ ...prev, projects: [saved, ...prev.projects] }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const updateProjectDb = useCallback(
    (id, payload) =>
      runDbWrite(
        () => apiUpdateProject(apiBaseUrl, id, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            projects: prev.projects.map((p) => (p.id === id ? saved : p)),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const deleteProjectDb = useCallback(
    (id) =>
      runDbWrite(
        () => apiDeleteProject(apiBaseUrl, id),
        () =>
          applyLocalAndCache((prev) => ({
            ...prev,
            projects: prev.projects.filter((p) => p.id !== id),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  // ─── Additional Projects CRUD ─────────────────────────────────────────────
  const createAdditionalDb = useCallback(
    (payload) =>
      runDbWrite(
        () => apiCreateAdditionalProject(apiBaseUrl, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            additionalProjects: [...prev.additionalProjects, saved],
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const updateAdditionalDb = useCallback(
    (id, payload) =>
      runDbWrite(
        () => apiUpdateAdditionalProject(apiBaseUrl, id, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            additionalProjects: prev.additionalProjects.map((a) => (a.id === id ? saved : a)),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const deleteAdditionalDb = useCallback(
    (id) =>
      runDbWrite(
        () => apiDeleteAdditionalProject(apiBaseUrl, id),
        () =>
          applyLocalAndCache((prev) => ({
            ...prev,
            additionalProjects: prev.additionalProjects.filter((a) => a.id !== id),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  // ─── Skills CRUD ──────────────────────────────────────────────────────────
  const createSkillDb = useCallback(
    (payload) =>
      runDbWrite(
        () => apiCreateSkill(apiBaseUrl, payload),
        (saved) => applyLocalAndCache((prev) => ({ ...prev, skills: [...prev.skills, saved] }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const updateSkillDb = useCallback(
    (id, payload) =>
      runDbWrite(
        () => apiUpdateSkill(apiBaseUrl, id, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            skills: prev.skills.map((s) => (s.id === id ? saved : s)),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const deleteSkillDb = useCallback(
    (id) =>
      runDbWrite(
        () => apiDeleteSkill(apiBaseUrl, id),
        () =>
          applyLocalAndCache((prev) => ({
            ...prev,
            skills: prev.skills.filter((s) => s.id !== id),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  // ─── Experience CRUD ──────────────────────────────────────────────────────
  const createExperienceDb = useCallback(
    (payload) =>
      runDbWrite(
        () => apiCreateExperience(apiBaseUrl, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({ ...prev, experience: [saved, ...prev.experience] }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const updateExperienceDb = useCallback(
    (id, payload) =>
      runDbWrite(
        () => apiUpdateExperience(apiBaseUrl, id, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            experience: prev.experience.map((e) => (e.id === id ? saved : e)),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const deleteExperienceDb = useCallback(
    (id) =>
      runDbWrite(
        () => apiDeleteExperience(apiBaseUrl, id),
        () =>
          applyLocalAndCache((prev) => ({
            ...prev,
            experience: prev.experience.filter((e) => e.id !== id),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  // ─── Achievements CRUD ────────────────────────────────────────────────────
  const createAchievementDb = useCallback(
    (payload) =>
      runDbWrite(
        () => apiCreateAchievement(apiBaseUrl, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({ ...prev, achievements: [...prev.achievements, saved] }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const updateAchievementDb = useCallback(
    (id, payload) =>
      runDbWrite(
        () => apiUpdateAchievement(apiBaseUrl, id, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            achievements: prev.achievements.map((a) => (a.id === id ? saved : a)),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const deleteAchievementDb = useCallback(
    (id) =>
      runDbWrite(
        () => apiDeleteAchievement(apiBaseUrl, id),
        () =>
          applyLocalAndCache((prev) => ({
            ...prev,
            achievements: prev.achievements.filter((a) => a.id !== id),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  // ─── Certifications CRUD ──────────────────────────────────────────────────
  const createCertificationDb = useCallback(
    (payload) =>
      runDbWrite(
        () => apiCreateCertification(apiBaseUrl, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            certifications: [...prev.certifications, saved],
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const updateCertificationDb = useCallback(
    (id, payload) =>
      runDbWrite(
        () => apiUpdateCertification(apiBaseUrl, id, payload),
        (saved) =>
          applyLocalAndCache((prev) => ({
            ...prev,
            certifications: prev.certifications.map((c) => (c.id === id ? saved : c)),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  const deleteCertificationDb = useCallback(
    (id) =>
      runDbWrite(
        () => apiDeleteCertification(apiBaseUrl, id),
        () =>
          applyLocalAndCache((prev) => ({
            ...prev,
            certifications: prev.certifications.filter((c) => c.id !== id),
          }))
      ),
    [apiBaseUrl, applyLocalAndCache, runDbWrite]
  );

  // ─── Full Import & Reset ──────────────────────────────────────────────────
  const importPortfolioDb = useCallback(
    (jsonData) =>
      runDbWrite(
        () => apiReplacePortfolio(apiBaseUrl, jsonData),
        (resData) => {
          if (resData?.portfolio) {
            const merged = mergeWithDefaults(resData.portfolio, apiBaseUrl);
            setPortfolio(merged);
            writeCache(merged);
          }
        }
      ),
    [apiBaseUrl, runDbWrite]
  );

  const resetPortfolioDb = useCallback(
    () =>
      runDbWrite(
        () => apiResetPortfolio(apiBaseUrl),
        (fresh) => {
          const merged = mergeWithDefaults(fresh || DEFAULT_PORTFOLIO, apiBaseUrl);
          setPortfolio(merged);
          writeCache(merged);
        }
      ),
    [apiBaseUrl, runDbWrite]
  );

  // ─── Contact Messages (DB + Pagination) ───────────────────────────────────
  const submitContactDb = useCallback(
    async (payload) => {
      const res = await apiSubmitContact(apiBaseUrl, payload);
      return res;
    },
    [apiBaseUrl]
  );

  const loadMessagesPage = useCallback(
    async (page = 0, size = 10) => {
      const res = await apiGetMessagesPage(apiBaseUrl, page, size);
      if (res.ok && res.data) {
        setMessagesPage(res.data);
      }
      return res;
    },
    [apiBaseUrl]
  );

  const markMessageReadDb = useCallback(
    async (id, read) => {
      const res = await apiMarkMessageRead(apiBaseUrl, id, read);
      if (res.ok) {
        setMessagesPage((prev) => {
          const existing = prev.content.find((m) => m.id === id);
          let nextUnread = prev.unreadCount || 0;
          if (existing && Boolean(existing.read) !== Boolean(read)) {
            nextUnread = Math.max(0, nextUnread + (read ? -1 : 1));
          }
          return {
            ...prev,
            unreadCount: nextUnread,
            content: prev.content.map((m) => (m.id === id ? { ...m, read } : m)),
          };
        });
      }
      return res;
    },
    [apiBaseUrl]
  );

  const deleteMessageDb = useCallback(
    async (id) => {
      const res = await apiDeleteMessage(apiBaseUrl, id);
      if (res.ok) {
        setMessagesPage((prev) => ({
          ...prev,
          totalElements: Math.max(0, prev.totalElements - 1),
          content: prev.content.filter((m) => m.id !== id),
        }));
      }
      return res;
    },
    [apiBaseUrl]
  );

  // ─── Unanswered & Logs ────────────────────────────────────────────────────
  const refreshUnansweredDb = useCallback(async () => {
    const list = await fetchUnansweredQuestions(apiBaseUrl);
    if (Array.isArray(list)) setUnansweredQuestions(list);
  }, [apiBaseUrl]);

  const resolveUnansweredDb = useCallback(
    async (id, payload) => {
      const res = await apiResolveUnanswered(apiBaseUrl, id, payload);
      if (res.ok) {
        setUnansweredQuestions((prev) =>
          prev.map((q) => (q.id === id ? { ...q, status: 'resolved' } : q))
        );
      }
      return res;
    },
    [apiBaseUrl]
  );

  const deleteUnansweredDb = useCallback(
    async (id) => {
      const res = await apiDeleteUnanswered(apiBaseUrl, id);
      if (res.ok) {
        setUnansweredQuestions((prev) => prev.filter((q) => q.id !== id));
      }
      return res;
    },
    [apiBaseUrl]
  );

  const logChatInteraction = useCallback((entry) => {
    setLocalChatLogs((prev) => [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        ...entry,
      },
      ...prev.slice(0, 59),
    ]);
  }, []);

  const clearLocalChatLogs = useCallback(() => setLocalChatLogs([]), []);

  const unreadCount = messagesPage.unreadCount || 0;
  const pendingUnansweredCount = unansweredQuestions.filter((q) => q.status === 'pending').length;

  return (
    <PortfolioContext.Provider
      value={{
        apiBaseUrl,
        portfolio,
        isLoadingPortfolio,
        syncStatus,
        syncError,
        refreshPortfolioFromDb,
        saveProfileToDb,
        createProjectDb,
        updateProjectDb,
        deleteProjectDb,
        createAdditionalDb,
        updateAdditionalDb,
        deleteAdditionalDb,
        createSkillDb,
        updateSkillDb,
        deleteSkillDb,
        createExperienceDb,
        updateExperienceDb,
        deleteExperienceDb,
        createAchievementDb,
        updateAchievementDb,
        deleteAchievementDb,
        createCertificationDb,
        updateCertificationDb,
        deleteCertificationDb,
        importPortfolioDb,
        resetPortfolioDb,
        messagesPage,
        unreadCount,
        submitContactDb,
        loadMessagesPage,
        markMessageReadDb,
        deleteMessageDb,
        unansweredQuestions,
        pendingUnansweredCount,
        refreshUnansweredDb,
        resolveUnansweredDb,
        deleteUnansweredDb,
        localChatLogs,
        logChatInteraction,
        clearLocalChatLogs,
        adminUsername,
        isAdminAuthenticated,
        loginAdmin,
        logoutAdmin,
        updateAdminCredentialsDb,
        isChatOpen,
        setIsChatOpen,
        isAdminOpen,
        setIsAdminOpen,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside PortfolioProvider');
  return ctx;
}
