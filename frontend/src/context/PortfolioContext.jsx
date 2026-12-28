import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  ACCENT_PRESETS,
  DEFAULT_ADMIN_AUTH,
  DEFAULT_PORTFOLIO,
  STORAGE_KEYS,
} from '../data/defaultPortfolio';
import { fetchLivePortfolio, saveLivePortfolio } from '../services/chatService';

const PortfolioContext = createContext(null);

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function PortfolioProvider({ children }) {
  const [portfolio, setPortfolio] = useState(() => {
    const saved = safeRead(STORAGE_KEYS.portfolio, null);
    if (!saved) return DEFAULT_PORTFOLIO;
    const envApiUrl = (import.meta.env.VITE_API_BASE_URL || 'https://gtk-portfolio.onrender.com').replace(/\/$/, '');
    const savedApiUrl = saved.chatbot?.apiBaseUrl || '';
    const isProdHost =
      typeof window !== 'undefined' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';
    const resolvedApiUrl =
      isProdHost && (!savedApiUrl || savedApiUrl.includes('localhost'))
        ? envApiUrl
        : savedApiUrl || DEFAULT_PORTFOLIO.chatbot.apiBaseUrl;
    return {
      ...DEFAULT_PORTFOLIO,
      ...saved,
      brand: { ...DEFAULT_PORTFOLIO.brand, ...(saved.brand || {}) },
      hero: { ...DEFAULT_PORTFOLIO.hero, ...(saved.hero || {}) },
      about: { ...DEFAULT_PORTFOLIO.about, ...(saved.about || {}) },
      socials: { ...DEFAULT_PORTFOLIO.socials, ...(saved.socials || {}) },
      chatbot: {
        ...DEFAULT_PORTFOLIO.chatbot,
        ...(saved.chatbot || {}),
        apiBaseUrl: resolvedApiUrl,
      },
    };
  });

  const [messages, setMessages] = useState(() =>
    safeRead(STORAGE_KEYS.messages, [
      {
        id: 'msg-welcome',
        name: 'Sample Recruiter',
        email: 'recruiter@company.example',
        subject: 'Java / Spring Boot Developer Opportunity',
        body: 'Hi Tharun! Impressed by your Spring Cloud PTMS microservices architecture and MSAF-Net research. Would love to connect regarding our fresher backend developer openings.',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        read: false,
      },
    ])
  );

  const [localChatLogs, setLocalChatLogs] = useState(() =>
    safeRead(STORAGE_KEYS.localChatLog, [])
  );

  const [unansweredQuestions, setUnansweredQuestions] = useState(() =>
    safeRead('tharun_portfolio_unanswered_v1', [])
  );

  const [adminAuth, setAdminAuth] = useState(() =>
    safeRead(STORAGE_KEYS.adminAuth, DEFAULT_ADMIN_AUTH)
  );

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() =>
    sessionStorage.getItem(STORAGE_KEYS.adminSession) === 'true'
  );

  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'saving' | 'synced' | 'offline'
  const skipNextSyncRef = useRef(true);
  const hasHydratedRef = useRef(false);

  // Pull latest saved portfolio state from Spring Boot / Supabase so all browsers stay in sync
  useEffect(() => {
    let active = true;
    const apiBase = portfolio.chatbot?.apiBaseUrl || DEFAULT_PORTFOLIO.chatbot.apiBaseUrl;
    fetchLivePortfolio(apiBase).then((remote) => {
      if (!active) return;
      hasHydratedRef.current = true;
      if (remote && typeof remote === 'object' && remote.brand) {
        skipNextSyncRef.current = true;
        setPortfolio((prev) => ({
          ...DEFAULT_PORTFOLIO,
          ...remote,
          brand: { ...DEFAULT_PORTFOLIO.brand, ...(remote.brand || {}) },
          hero: { ...DEFAULT_PORTFOLIO.hero, ...(remote.hero || {}) },
          about: { ...DEFAULT_PORTFOLIO.about, ...(remote.about || {}) },
          socials: { ...DEFAULT_PORTFOLIO.socials, ...(remote.socials || {}) },
          chatbot: {
            ...DEFAULT_PORTFOLIO.chatbot,
            ...(remote.chatbot || {}),
            apiBaseUrl: prev.chatbot?.apiBaseUrl || remote.chatbot?.apiBaseUrl || DEFAULT_PORTFOLIO.chatbot.apiBaseUrl,
          },
        }));
        setSyncStatus('synced');
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync CSS accent theme variables dynamically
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
      localStorage.setItem(STORAGE_KEYS.portfolio, JSON.stringify(portfolio));
    } catch {
      // Ignore quota errors (e.g. huge base64 portrait uploads)
    }
    if (!hasHydratedRef.current) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    // Debounce sync to Spring Boot + Supabase + live RAG
    const timer = setTimeout(async () => {
      setSyncStatus('saving');
      const res = await saveLivePortfolio(portfolio.chatbot?.apiBaseUrl, portfolio);
      setSyncStatus(res?.saved ? 'synced' : 'offline');
    }, 650);
    return () => clearTimeout(timer);
  }, [portfolio]);

  const forceSyncPortfolio = useCallback(async (overrideData) => {
    const data = overrideData || portfolio;
    setSyncStatus('saving');
    const res = await saveLivePortfolio(data.chatbot?.apiBaseUrl, data);
    setSyncStatus(res?.saved ? 'synced' : 'offline');
    return Boolean(res?.saved);
  }, [portfolio]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(messages));
    } catch {
      // Ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.localChatLog, JSON.stringify(localChatLogs.slice(0, 60)));
    } catch {
      // Ignore storage errors
    }
  }, [localChatLogs]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'tharun_portfolio_unanswered_v1',
        JSON.stringify(unansweredQuestions.slice(0, 80))
      );
    } catch {
      // Ignore storage errors
    }
  }, [unansweredQuestions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.adminAuth, JSON.stringify(adminAuth));
    } catch {
      // Ignore storage errors
    }
  }, [adminAuth]);

  const updateSection = useCallback((section, value) => {
    setPortfolio((prev) => ({
      ...prev,
      [section]: typeof value === 'function' ? value(prev[section]) : value,
    }));
  }, []);

  const addContactMessage = useCallback((payload) => {
    const newMsg = {
      id: `msg-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim(),
      subject: payload.subject?.trim() || 'Portfolio Inquiry',
      body: payload.body.trim(),
      createdAt: new Date().toISOString(),
      read: false,
    };
    setMessages((prev) => [newMsg, ...prev]);
    return newMsg;
  }, []);

  const markMessageRead = useCallback((id, read = true) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read } : m)));
  }, []);

  const deleteMessage = useCallback((id) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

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

  const clearLocalChatLogs = useCallback(() => {
    setLocalChatLogs([]);
  }, []);

  const addUnansweredQuestion = useCallback((entry) => {
    setUnansweredQuestions((prev) => {
      const normalized = (entry.question || '').trim().toLowerCase();
      if (!normalized) return prev;
      // Avoid duplicates if visitor repeats exact question
      if (prev.some((q) => q.question.trim().toLowerCase() === normalized && q.status === 'pending')) {
        return prev;
      }
      return [
        {
          id: `uq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sessionId: entry.sessionId || 'visitor',
          question: entry.question.trim(),
          botReply: entry.botReply || '',
          status: 'pending',
          timestamp: new Date().toISOString(),
        },
        ...prev.slice(0, 79),
      ];
    });
  }, []);

  const resolveUnansweredLocal = useCallback((id) => {
    setUnansweredQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, status: 'resolved' } : q))
    );
  }, []);

  const deleteUnansweredLocal = useCallback((id) => {
    setUnansweredQuestions((prev) => prev.filter((q) => q.id !== id));
  }, []);

  const loginAdmin = useCallback(
    (username, password) => {
      const ok =
        username.trim() === adminAuth.username && password === adminAuth.passwordHash;
      if (ok) {
        setIsAdminAuthenticated(true);
        sessionStorage.setItem(STORAGE_KEYS.adminSession, 'true');
      }
      return ok;
    },
    [adminAuth]
  );

  const logoutAdmin = useCallback(() => {
    setIsAdminAuthenticated(false);
    sessionStorage.removeItem(STORAGE_KEYS.adminSession);
  }, []);

  const updateAdminCredentials = useCallback((username, newPassword) => {
    const nextAuth = {
      username: (username || '').trim() || 'admin',
      passwordHash: newPassword,
    };
    setAdminAuth(nextAuth);
    try {
      localStorage.setItem(STORAGE_KEYS.adminAuth, JSON.stringify(nextAuth));
    } catch {
      // Ignore storage errors
    }
    return nextAuth;
  }, []);

  const resetAdminCredentials = useCallback(() => {
    setAdminAuth(DEFAULT_ADMIN_AUTH);
    try {
      localStorage.setItem(STORAGE_KEYS.adminAuth, JSON.stringify(DEFAULT_ADMIN_AUTH));
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_ADMIN_AUTH;
  }, []);

  const resetPortfolio = useCallback(() => {
    setPortfolio(DEFAULT_PORTFOLIO);
    localStorage.removeItem(STORAGE_KEYS.portfolio);
    saveLivePortfolio(DEFAULT_PORTFOLIO.chatbot?.apiBaseUrl, DEFAULT_PORTFOLIO).then((r) =>
      setSyncStatus(r?.saved ? 'synced' : 'offline')
    );
  }, []);

  const importPortfolio = useCallback((jsonData) => {
    if (!jsonData || typeof jsonData !== 'object') {
      throw new Error('Invalid JSON structure');
    }
    setPortfolio({
      ...DEFAULT_PORTFOLIO,
      ...jsonData,
      brand: { ...DEFAULT_PORTFOLIO.brand, ...(jsonData.brand || {}) },
      hero: { ...DEFAULT_PORTFOLIO.hero, ...(jsonData.hero || {}) },
      about: { ...DEFAULT_PORTFOLIO.about, ...(jsonData.about || {}) },
      socials: { ...DEFAULT_PORTFOLIO.socials, ...(jsonData.socials || {}) },
      chatbot: { ...DEFAULT_PORTFOLIO.chatbot, ...(jsonData.chatbot || {}) },
    });
  }, []);

  const unreadCount = messages.filter((m) => !m.read).length;
  const pendingUnansweredCount = unansweredQuestions.filter((q) => q.status === 'pending').length;

  return (
    <PortfolioContext.Provider
      value={{
        portfolio,
        setPortfolio,
        updateSection,
        resetPortfolio,
        importPortfolio,
        messages,
        unreadCount,
        addContactMessage,
        markMessageRead,
        deleteMessage,
        localChatLogs,
        logChatInteraction,
        clearLocalChatLogs,
        unansweredQuestions,
        pendingUnansweredCount,
        addUnansweredQuestion,
        resolveUnansweredLocal,
        deleteUnansweredLocal,
        adminAuth,
        isAdminAuthenticated,
        loginAdmin,
        logoutAdmin,
        updateAdminCredentials,
        resetAdminCredentials,
        isChatOpen,
        setIsChatOpen,
        isAdminOpen,
        setIsAdminOpen,
        syncStatus,
        forceSyncPortfolio,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}

