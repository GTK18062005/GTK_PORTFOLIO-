import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Bot,
  Briefcase,
  Check,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { ACCENT_PRESETS } from '../data/defaultPortfolio';
import {
  checkBackendHealth,
  clearBackendChatHistory,
  deleteUnansweredOnBackend,
  fetchBackendChatHistory,
  fetchUnansweredQuestions,
  resolveUnansweredOnBackend,
} from '../services/chatService';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Hero & Profile', icon: User },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'skills', label: 'Skills & Exp', icon: Briefcase },
  { id: 'chatbot', label: 'AI Chatbot', icon: Bot },
  { id: 'unanswered', label: 'Unanswered', icon: HelpCircle },
  { id: 'inbox', label: 'Inbox', icon: Mail },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/12 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)]';
const labelCls =
  'block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-white/50 mb-1.5';

export default function AdminPortal() {
  const {
    portfolio,
    updateSection,
    resetPortfolio,
    importPortfolio,
    messages,
    unreadCount,
    markMessageRead,
    deleteMessage,
    localChatLogs,
    clearLocalChatLogs,
    unansweredQuestions,
    pendingUnansweredCount,
    resolveUnansweredLocal,
    deleteUnansweredLocal,
    adminAuth,
    isAdminAuthenticated,
    loginAdmin,
    logoutAdmin,
    updateAdminCredentials,
    resetAdminCredentials,
    isAdminOpen,
    setIsAdminOpen,
    syncStatus,
    forceSyncPortfolio,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState('overview');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [toast, setToast] = useState('');

  const [backendHealth, setBackendHealth] = useState({ online: false, provider: 'checking' });
  const [backendLogs, setBackendLogs] = useState([]);
  const [backendUnanswered, setBackendUnanswered] = useState([]);
  const [answeringId, setAnsweringId] = useState(null);
  const [answerDraft, setAnswerDraft] = useState({ keywords: '', answer: '' });

  // Project draft (+ edit mode)
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [newProject, setNewProject] = useState({
    title: '',
    category: 'Backend',
    status: 'Completed',
    year: String(new Date().getFullYear()),
    summary: '',
    description: '',
    techText: 'Java, Spring Boot, React',
    metrics: '',
    liveUrl: '',
    repoUrl: '',
  });

  // Skill draft
  const [newSkill, setNewSkill] = useState({ name: '', category: 'Backend & Microservices', level: 85 });

  // Experience draft (+ edit mode)
  const [editingExpId, setEditingExpId] = useState(null);
  const [newExp, setNewExp] = useState({
    role: '',
    company: '',
    period: '2026 — Present',
    location: 'Remote',
    summary: '',
  });

  // FAQ draft
  const [newFaq, setNewFaq] = useState({ keywords: '', question: '', answer: '' });

  // Password change draft
  const [credForm, setCredForm] = useState({
    username: adminAuth.username,
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCredPass, setShowCredPass] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [credFeedback, setCredFeedback] = useState(null);

  // Keep Settings username field synced with saved credentials
  useEffect(() => {
    setCredForm((prev) => ({ ...prev, username: adminAuth.username || '' }));
  }, [adminAuth.username, isAdminOpen]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  const refreshBackend = async () => {
    const health = await checkBackendHealth(portfolio.chatbot.apiBaseUrl);
    setBackendHealth(health);
    if (health.online) {
      const history = await fetchBackendChatHistory(portfolio.chatbot.apiBaseUrl);
      if (Array.isArray(history)) setBackendLogs(history);
      const uq = await fetchUnansweredQuestions(portfolio.chatbot.apiBaseUrl);
      if (Array.isArray(uq)) setBackendUnanswered(uq);
    }
  };

  // Merge backend + local unanswered questions without duplicates
  const allUnanswered = (() => {
    const seen = new Set();
    const merged = [];
    for (const item of [...backendUnanswered, ...unansweredQuestions]) {
      const key = (item.question || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(item);
    }
    return merged;
  })();
  const totalPendingUnanswered = Math.max(
    pendingUnansweredCount,
    allUnanswered.filter((q) => q.status === 'pending').length
  );

  const handleResolveUnanswered = async (item, teachAi = false) => {
    const answerText = teachAi ? answerDraft.answer.trim() : '';
    if (teachAi && !answerText) {
      showToast('Please enter an answer before training AI.');
      return;
    }
    if (teachAi) {
      const kw =
        answerDraft.keywords.trim() ||
        item.question
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length >= 4)
          .slice(0, 4)
          .join(', ');
      updateSection('chatbot', (prev) => ({
        ...prev,
        customFaqs: [
          { id: `faq-${Date.now()}`, keywords: kw, question: item.question, answer: answerText },
          ...(prev.customFaqs || []),
        ],
      }));
    }
    resolveUnansweredLocal(item.id);
    setBackendUnanswered((prev) =>
      prev.map((q) => (q.id === item.id ? { ...q, status: 'resolved' } : q))
    );
    await resolveUnansweredOnBackend(portfolio.chatbot.apiBaseUrl, item.id, {
      answer: answerText,
      category: 'faq',
      title: item.question.slice(0, 60),
    });
    setAnsweringId(null);
    setAnswerDraft({ keywords: '', answer: '' });
    showToast(teachAi ? 'Answered & added to AI knowledge base!' : 'Marked as resolved.');
  };

  const handleDeleteUnanswered = async (item) => {
    deleteUnansweredLocal(item.id);
    setBackendUnanswered((prev) => prev.filter((q) => q.id !== item.id));
    await deleteUnansweredOnBackend(portfolio.chatbot.apiBaseUrl, item.id);
    showToast('Question deleted.');
  };

  useEffect(() => {
    if (isAdminOpen && isAdminAuthenticated) {
      refreshBackend();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminOpen, isAdminAuthenticated]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (!loginUser.trim() || !loginPass) {
      setLoginError('Please enter both username and password.');
      return;
    }
    if (loginAdmin(loginUser, loginPass)) {
      setLoginError('');
      setLoginPass('');
      showToast('Welcome back, Admin.');
    } else {
      setLoginError('Invalid username or password.');
    }
  };

  const handleUpdateCredentials = (e) => {
    e.preventDefault();
    setCredFeedback(null);

    const nextUser = credForm.username.trim();
    if (!nextUser) {
      setCredFeedback({ type: 'error', text: 'Username cannot be empty.' });
      return;
    }
    if (!credForm.currentPassword) {
      setCredFeedback({ type: 'error', text: 'Please enter your current password to confirm changes.' });
      return;
    }
    if (credForm.currentPassword !== adminAuth.passwordHash) {
      setCredFeedback({ type: 'error', text: 'Current password is incorrect.' });
      return;
    }
    if (!credForm.newPassword || credForm.newPassword.length < 4) {
      setCredFeedback({ type: 'error', text: 'New password must be at least 4 characters.' });
      return;
    }
    if (credForm.newPassword !== credForm.confirmPassword) {
      setCredFeedback({ type: 'error', text: 'New password and confirm password do not match.' });
      return;
    }

    updateAdminCredentials(nextUser, credForm.newPassword);
    setCredForm({
      username: nextUser,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setCredFeedback({
      type: 'success',
      text: `Saved! Your Admin login is now "${nextUser}" with your updated password.`,
    });
    showToast('Admin credentials updated.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(portfolio, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON.');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importPortfolio(JSON.parse(String(reader.result)));
        showToast('Portfolio JSON imported successfully.');
      } catch {
        showToast('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handlePortraitUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateSection('hero', (prev) => ({ ...prev, portraitUrl: String(reader.result) }));
      showToast('Hero portrait updated.');
    };
    reader.readAsDataURL(file);
  };

  const handleAddProject = (e) => {
    e.preventDefault();
    if (!newProject.title.trim() || !newProject.summary.trim()) {
      showToast('Project title and summary are required.');
      return;
    }
    const projectObj = {
      id: editingProjectId || `p-${Date.now()}`,
      title: newProject.title.trim(),
      category: newProject.category,
      status: newProject.status.trim() || 'Completed',
      year: newProject.year.trim() || String(new Date().getFullYear()),
      featured: true,
      summary: newProject.summary.trim(),
      description: (newProject.description || newProject.summary).trim(),
      tech: newProject.techText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      metrics: newProject.metrics.trim(),
      liveUrl: newProject.liveUrl.trim() || newProject.repoUrl.trim() || '#',
      repoUrl: newProject.repoUrl.trim() || '#',
    };

    updateSection('projects', (prev) =>
      editingProjectId
        ? prev.map((item) => (item.id === editingProjectId ? projectObj : item))
        : [projectObj, ...prev]
    );
    setEditingProjectId(null);
    setNewProject({
      title: '',
      category: 'Backend',
      status: 'Completed',
      year: String(new Date().getFullYear()),
      summary: '',
      description: '',
      techText: 'Java, Spring Boot, React',
      metrics: '',
      liveUrl: '',
      repoUrl: '',
    });
    showToast(editingProjectId ? 'Project updated & syncing to AI!' : 'Project added & syncing to AI!');
  };

  const handleStartEditProject = (p) => {
    setEditingProjectId(p.id);
    setNewProject({
      title: p.title || '',
      category: p.category || 'Backend',
      status: p.status || '',
      year: p.year || String(new Date().getFullYear()),
      summary: p.summary || '',
      description: p.description || p.summary || '',
      techText: Array.isArray(p.tech) ? p.tech.join(', ') : p.tech || '',
      metrics: p.metrics || '',
      liveUrl: p.liveUrl && p.liveUrl !== '#' ? p.liveUrl : '',
      repoUrl: p.repoUrl && p.repoUrl !== '#' ? p.repoUrl : '',
    });
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (!newSkill.name.trim()) {
      showToast('Enter a skill name first.');
      return;
    }
    const clampedLevel = Math.max(10, Math.min(100, Number(newSkill.level) || 80));
    updateSection('skills', (prev) => [
      ...prev,
      { id: `sk-${Date.now()}`, name: newSkill.name.trim(), category: newSkill.category, level: clampedLevel },
    ]);
    setNewSkill({ name: '', category: newSkill.category, level: 85 });
    showToast('Skill added & syncing to AI!');
  };

  const handleAddExp = (e) => {
    e.preventDefault();
    if (!newExp.role.trim() || !newExp.company.trim()) {
      showToast('Role and company/institution are required.');
      return;
    }
    if (editingExpId) {
      updateSection('experience', (prev) =>
        prev.map((item) =>
          item.id === editingExpId
            ? { ...item, ...newExp, role: newExp.role.trim(), company: newExp.company.trim() }
            : item
        )
      );
      setEditingExpId(null);
      showToast('Experience entry updated!');
    } else {
      updateSection('experience', (prev) => [
        { id: `ex-${Date.now()}`, ...newExp, role: newExp.role.trim(), company: newExp.company.trim(), bullets: [] },
        ...prev,
      ]);
      showToast('Experience entry added!');
    }
    setNewExp({
      role: '',
      company: '',
      period: '2026 — Present',
      location: 'Remote',
      summary: '',
    });
  };

  const handleAddFaq = (e) => {
    e.preventDefault();
    if (!newFaq.keywords.trim() || !newFaq.answer.trim()) return;
    updateSection('chatbot', (prev) => ({
      ...prev,
      customFaqs: [
        { id: `faq-${Date.now()}`, ...newFaq },
        ...(prev.customFaqs || []),
      ],
    }));
    setNewFaq({ keywords: '', question: '', answer: '' });
    showToast('AI FAQ rule saved — chatbot knows it immediately!');
  };

  return (
    <AnimatePresence>
      {isAdminOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-lg flex items-center justify-center p-2 sm:p-5"
          onClick={() => setIsAdminOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1160px] h-[90vh] max-h-[820px] rounded-2xl border border-white/12 bg-[#08080a] overflow-hidden flex flex-col shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
          >
            {/* Top Bar */}
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0b0b0d] flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[rgba(var(--accent-rgb),0.16)] border border-[rgba(var(--accent-rgb),0.4)] flex items-center justify-center text-[var(--accent-bright)]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl uppercase tracking-wide text-white leading-none">
                    Admin Access Console
                  </h2>
                  <p className="font-mono-tech text-[10px] text-white/45 mt-0.5">
                    Live portfolio CMS · AI Chatbot knowledge &amp; inbox control
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {toast && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] text-emerald-300">
                    <Check className="w-3.5 h-3.5" />
                    {toast}
                  </span>
                )}
                {isAdminAuthenticated && (
                  <button
                    onClick={async () => {
                      const ok = await forceSyncPortfolio();
                      showToast(ok ? 'Synced live to database & AI!' : 'Saved locally (backend offline).');
                    }}
                    title="Save and sync all changes to live backend & AI"
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                      syncStatus === 'synced'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : syncStatus === 'saving'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                        : 'border-white/15 bg-white/[0.04] text-white/75 hover:border-[var(--accent)]'
                    }`}
                  >
                    <RefreshCw className={`w-3 h-3 ${syncStatus === 'saving' ? 'animate-spin' : ''}`} />
                    {syncStatus === 'synced'
                      ? 'Synced Live'
                      : syncStatus === 'saving'
                      ? 'Syncing...'
                      : 'Sync Live'}
                  </button>
                )}
                {isAdminAuthenticated && (
                  <button
                    onClick={() => {
                      logoutAdmin();
                      showToast('Signed out.');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-white/12 hover:border-red-500/50 hover:text-red-300 text-xs text-white/70 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                )}
                <button
                  onClick={() => setIsAdminOpen(false)}
                  className="w-9 h-9 rounded-lg border border-white/12 hover:bg-white/10 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Login Gate vs Authenticated Dashboard */}
            {!isAdminAuthenticated ? (
              <div className="flex-1 flex items-center justify-center p-6 bg-obsidian-grid">
                <form
                  onSubmit={handleLogin}
                  className="glass-panel-accent rounded-2xl p-7 sm:p-9 w-full max-w-md space-y-5"
                >
                  <div className="flex flex-col items-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-[rgba(var(--accent-rgb),0.15)] border border-[rgba(var(--accent-rgb),0.4)] flex items-center justify-center text-[var(--accent-bright)] mb-4">
                      <Lock className="w-7 h-7" />
                    </div>
                    <h3 className="font-display text-3xl uppercase text-white">
                      Authorized Access
                    </h3>
                    <p className="mt-1.5 font-mono-tech text-[11px] text-white/55">
                      Sign in to edit portfolio content, manage AI chatbot FAQs, and read inbox messages.
                    </p>
                  </div>

                  <div>
                    <label className={labelCls}>Username</label>
                    <input
                      type="text"
                      name="admin-username"
                      autoComplete="username"
                      value={loginUser}
                      onChange={(e) => {
                        setLoginUser(e.target.value);
                        if (loginError) setLoginError('');
                      }}
                      className={inputCls}
                      placeholder="Enter username"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Password</label>
                    <div className="relative">
                      <input
                        type={showLoginPass ? 'text' : 'password'}
                        name="admin-password"
                        autoComplete="current-password"
                        value={loginPass}
                        onChange={(e) => {
                          setLoginPass(e.target.value);
                          if (loginError) setLoginError('');
                        }}
                        className={`${inputCls} pr-10`}
                        placeholder="Enter password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPass((prev) => !prev)}
                        aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/50 hover:text-white cursor-pointer"
                      >
                        {showLoginPass ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {loginError && (
                    <p className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-300">
                      {loginError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="btn-accent-glow w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.16em] text-white cursor-pointer"
                  >
                    Unlock Admin Dashboard
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex-1 flex flex-col md:flex-row min-h-0">
                {/* Sidebar Tabs */}
                <aside className="md:w-56 border-b md:border-b-0 md:border-r border-white/10 bg-[#0a0a0c] p-3 flex md:flex-col gap-1.5 overflow-x-auto shrink-0">
                  {TABS.map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                          active
                            ? 'bg-[rgba(var(--accent-rgb),0.15)] text-[var(--accent-bright)] border border-[rgba(var(--accent-rgb),0.35)]'
                            : 'text-white/65 hover:bg-white/[0.04] hover:text-white border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <tab.icon className="w-4 h-4 shrink-0" />
                          {tab.label}
                        </span>
                        {tab.id === 'inbox' && unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[10px] font-bold text-white">
                            {unreadCount}
                          </span>
                        )}
                        {tab.id === 'unanswered' && totalPendingUnanswered > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-[10px] font-bold text-black">
                            {totalPendingUnanswered}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </aside>

                {/* Tab Body */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
                  {/* ── OVERVIEW ── */}
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                          { label: 'Projects', value: portfolio.projects.length, icon: FolderKanban },
                          { label: 'Skills', value: portfolio.skills.length, icon: Sparkles },
                          { label: 'Unread Mail', value: unreadCount, icon: Mail },
                          { label: 'Unanswered AI', value: totalPendingUnanswered, icon: HelpCircle },
                        ].map((card) => (
                          <div key={card.label} className="glass-panel rounded-2xl p-4">
                            <div className="flex items-center justify-between text-white/45 mb-2">
                              <span className="font-mono-tech text-[10px] uppercase tracking-wider">
                                {card.label}
                              </span>
                              <card.icon className="w-4 h-4 text-[var(--accent-bright)]" />
                            </div>
                            <p className="font-display text-3xl text-white">{card.value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="glass-panel-accent rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
                              backendHealth.online
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            }`}
                          >
                            {backendHealth.online ? (
                              <Wifi className="w-5 h-5" />
                            ) : (
                              <WifiOff className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">
                              Spring Boot AI Chatbot Backend:{' '}
                              <span
                                className={
                                  backendHealth.online ? 'text-emerald-300' : 'text-amber-300'
                                }
                              >
                                {backendHealth.online ? 'Connected' : 'Offline (Fallback Active)'}
                              </span>
                            </p>
                            <p className="font-mono-tech text-[11px] text-white/55 mt-0.5">
                              Endpoint: {portfolio.chatbot.apiBaseUrl}/api/chat · Provider:{' '}
                              {backendHealth.provider}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={refreshBackend}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-black/40 hover:border-[var(--accent)] text-xs text-white/85 cursor-pointer shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Ping API
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="glass-panel rounded-2xl p-5 space-y-3">
                          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Activity className="w-4 h-4 text-[var(--accent-bright)]" />
                            Quick Backup Actions
                          </h3>
                          <div className="flex flex-wrap gap-2.5">
                            <button
                              onClick={handleExportJson}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[var(--accent)] text-xs text-white/85 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Export JSON
                            </button>
                            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[var(--accent)] text-xs text-white/85 cursor-pointer">
                              <Upload className="w-3.5 h-3.5" />
                              Import JSON
                              <input
                                type="file"
                                accept="application/json"
                                className="hidden"
                                onChange={handleImportJson}
                              />
                            </label>
                            <button
                              onClick={() => {
                                if (window.confirm('Reset all portfolio data to defaults?')) {
                                  resetPortfolio();
                                  showToast('Portfolio reset to defaults.');
                                }
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Reset
                            </button>
                          </div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5">
                          <h3 className="text-sm font-semibold text-white mb-2">
                            Latest Inbox Preview
                          </h3>
                          {messages[0] ? (
                            <div className="text-xs text-white/65 space-y-1">
                              <p className="text-white font-medium">
                                {messages[0].name}{' '}
                                <span className="text-white/40 font-normal">
                                  ({messages[0].email})
                                </span>
                              </p>
                              <p className="line-clamp-2">{messages[0].body}</p>
                            </div>
                          ) : (
                            <p className="text-xs text-white/40">No messages yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── HERO & PROFILE ── */}
                  {activeTab === 'profile' && (
                    <div className="space-y-6 max-w-3xl">
                      <div className="glass-panel rounded-2xl p-5 space-y-4">
                        <h3 className="font-display text-xl uppercase text-white">
                          Brand &amp; Portrait
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label className={labelCls}>Monogram (2 chars)</label>
                            <input
                              className={inputCls}
                              value={portfolio.brand.initials}
                              maxLength={2}
                              onChange={(e) =>
                                updateSection('brand', (p) => ({
                                  ...p,
                                  initials: e.target.value.toUpperCase(),
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Full Display Name</label>
                            <input
                              className={inputCls}
                              value={portfolio.brand.name}
                              onChange={(e) =>
                                updateSection('brand', (p) => ({ ...p, name: e.target.value }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Short Name</label>
                            <input
                              className={inputCls}
                              value={portfolio.brand.shortName}
                              onChange={(e) =>
                                updateSection('brand', (p) => ({ ...p, shortName: e.target.value }))
                              }
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 pt-2">
                          <img
                            src={portfolio.hero.portraitUrl}
                            alt="Hero preview"
                            className="w-16 h-20 object-cover rounded-xl border border-white/15 bg-black"
                          />
                          <div className="flex-1 min-w-[200px] space-y-2">
                            <label className={labelCls}>Portrait URL or Upload</label>
                            <div className="flex gap-2">
                              <input
                                className={inputCls}
                                value={portfolio.hero.portraitUrl}
                                onChange={(e) =>
                                  updateSection('hero', (p) => ({
                                    ...p,
                                    portraitUrl: e.target.value,
                                  }))
                                }
                              />
                              <label className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/[0.05] text-xs text-white/85 flex items-center gap-1.5 cursor-pointer shrink-0">
                                <Upload className="w-3.5 h-3.5" />
                                Upload
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={handlePortraitUpload}
                                />
                              </label>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="glass-panel rounded-2xl p-5 space-y-4">
                        <h3 className="font-display text-xl uppercase text-white">Hero Copy</h3>
                        <div>
                          <label className={labelCls}>Eyebrow Tagline</label>
                          <input
                            className={inputCls}
                            value={portfolio.hero.eyebrow}
                            onChange={(e) =>
                              updateSection('hero', (p) => ({ ...p, eyebrow: e.target.value }))
                            }
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className={labelCls}>Headline Line 1</label>
                            <input
                              className={inputCls}
                              value={portfolio.hero.headlineLine1}
                              onChange={(e) =>
                                updateSection('hero', (p) => ({
                                  ...p,
                                  headlineLine1: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Headline Line 2</label>
                            <input
                              className={inputCls}
                              value={portfolio.hero.headlineLine2}
                              onChange={(e) =>
                                updateSection('hero', (p) => ({
                                  ...p,
                                  headlineLine2: e.target.value,
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Accent Line 3</label>
                            <input
                              className={inputCls}
                              value={portfolio.hero.headlineLine3}
                              onChange={(e) =>
                                updateSection('hero', (p) => ({
                                  ...p,
                                  headlineLine3: e.target.value,
                                }))
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelCls}>Hero Subtitle</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={portfolio.hero.subtitle}
                            onChange={(e) =>
                              updateSection('hero', (p) => ({ ...p, subtitle: e.target.value }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Resume URL</label>
                          <input
                            className={inputCls}
                            value={portfolio.hero.resumeUrl}
                            onChange={(e) =>
                              updateSection('hero', (p) => ({ ...p, resumeUrl: e.target.value }))
                            }
                            placeholder="https://.../resume.pdf"
                          />
                        </div>
                      </div>

                      <div className="glass-panel rounded-2xl p-5 space-y-4">
                        <h3 className="font-display text-xl uppercase text-white">About Bio</h3>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={portfolio.about.bio}
                          onChange={(e) =>
                            updateSection('about', (p) => ({ ...p, bio: e.target.value }))
                          }
                        />
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                          {portfolio.stats.map((st, idx) => (
                            <div key={st.id} className="space-y-1.5">
                              <input
                                className={inputCls}
                                value={st.value}
                                onChange={(e) =>
                                  updateSection('stats', (prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, value: e.target.value } : item
                                    )
                                  )
                                }
                              />
                              <input
                                className={`${inputCls} text-[10px]`}
                                value={st.label}
                                onChange={(e) =>
                                  updateSection('stats', (prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, label: e.target.value } : item
                                    )
                                  )
                                }
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── PROJECTS ── */}
                  {activeTab === 'projects' && (
                    <div className="space-y-6">
                      <form
                        onSubmit={handleAddProject}
                        className="glass-panel-accent rounded-2xl p-5 space-y-4"
                      >
                        <h3 className="font-display text-xl uppercase text-white flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2">
                            <Plus className="w-5 h-5 text-[var(--accent-bright)]" />
                            {editingProjectId ? 'Edit Project' : 'Add New Project'}
                          </span>
                          {editingProjectId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProjectId(null);
                                setNewProject({
                                  title: '',
                                  category: 'Backend',
                                  status: 'Completed',
                                  year: String(new Date().getFullYear()),
                                  summary: '',
                                  description: '',
                                  techText: 'Java, Spring Boot, React',
                                  metrics: '',
                                  liveUrl: '',
                                  repoUrl: '',
                                });
                              }}
                              className="font-mono-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <input
                            className={`${inputCls} sm:col-span-2`}
                            placeholder="Project Title"
                            value={newProject.title}
                            onChange={(e) =>
                              setNewProject({ ...newProject, title: e.target.value })
                            }
                          />
                          <select
                            className={inputCls}
                            value={newProject.category}
                            onChange={(e) =>
                              setNewProject({ ...newProject, category: e.target.value })
                            }
                          >
                            {[
                              'Backend',
                              'Microservices',
                              'Full Stack',
                              'AI / Automation',
                              'Deep Learning',
                              'AI / ML',
                              'Cloud / Backend',
                            ].map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                          <input
                            className={inputCls}
                            placeholder="Year"
                            value={newProject.year}
                            onChange={(e) => setNewProject({ ...newProject, year: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            className={inputCls}
                            placeholder="Status (e.g. Completed · Featured)"
                            value={newProject.status}
                            onChange={(e) =>
                              setNewProject({ ...newProject, status: e.target.value })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="GitHub Repo URL"
                            value={newProject.repoUrl}
                            onChange={(e) =>
                              setNewProject({ ...newProject, repoUrl: e.target.value })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="Live Demo URL (optional)"
                            value={newProject.liveUrl}
                            onChange={(e) =>
                              setNewProject({ ...newProject, liveUrl: e.target.value })
                            }
                          />
                        </div>
                        <textarea
                          rows={2}
                          className={inputCls}
                          placeholder="Short project summary (shown on card)..."
                          value={newProject.summary}
                          onChange={(e) =>
                            setNewProject({ ...newProject, summary: e.target.value })
                          }
                        />
                        <textarea
                          rows={2}
                          className={inputCls}
                          placeholder="Detailed description (shown in modal & AI chatbot, optional)..."
                          value={newProject.description}
                          onChange={(e) =>
                            setNewProject({ ...newProject, description: e.target.value })
                          }
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            className={inputCls}
                            placeholder="Tech stack (comma-separated)"
                            value={newProject.techText}
                            onChange={(e) =>
                              setNewProject({ ...newProject, techText: e.target.value })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="Impact metric (optional)"
                            value={newProject.metrics}
                            onChange={(e) =>
                              setNewProject({ ...newProject, metrics: e.target.value })
                            }
                          />
                        </div>
                        <button
                          type="submit"
                          className="btn-accent-glow px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white cursor-pointer"
                        >
                          {editingProjectId ? 'Update Project' : 'Publish Project'}
                        </button>
                      </form>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {portfolio.projects.map((p) => (
                          <div
                            key={p.id}
                            className="glass-panel rounded-2xl p-4 flex items-start justify-between gap-3"
                          >
                            <div>
                              <span className="font-mono-tech text-[10px] uppercase text-[var(--accent-bright)]">
                                {p.category} · {p.year}
                              </span>
                              <h4 className="font-display text-xl uppercase text-white mt-0.5">
                                {p.title}
                              </h4>
                              <p className="text-xs text-white/55 mt-1 line-clamp-2">{p.summary}</p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => handleStartEditProject(p)}
                                title="Edit project"
                                className="p-2 rounded-lg border border-white/10 hover:border-[rgba(var(--accent-rgb),0.45)] text-white/50 hover:text-[var(--accent-bright)] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  updateSection('projects', (prev) =>
                                    prev.filter((item) => item.id !== p.id)
                                  );
                                  if (editingProjectId === p.id) setEditingProjectId(null);
                                  showToast('Project removed & syncing to AI.');
                                }}
                                title="Delete project"
                                className="p-2 rounded-lg border border-white/10 hover:border-red-500/40 text-white/50 hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ── SKILLS & EXPERIENCE ── */}
                  {activeTab === 'skills' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <form onSubmit={handleAddSkill} className="glass-panel rounded-2xl p-5 space-y-3">
                          <h3 className="font-display text-xl uppercase text-white">Add Skill</h3>
                          <input
                            className={inputCls}
                            placeholder="Skill Name (e.g. Kubernetes)"
                            value={newSkill.name}
                            onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <select
                              className={inputCls}
                              value={newSkill.category}
                              onChange={(e) =>
                                setNewSkill({ ...newSkill, category: e.target.value })
                              }
                            >
                              <option value="Languages & Core">Languages &amp; Core</option>
                              <option value="Backend & Microservices">Backend &amp; Microservices</option>
                              <option value="Frontend & Databases">Frontend &amp; Databases</option>
                              <option value="AI, ML & Research">AI, ML &amp; Research</option>
                              <option value="Tools & Cloud">Tools &amp; Cloud</option>
                            </select>
                            <input
                              type="number"
                              min={10}
                              max={100}
                              className={inputCls}
                              value={newSkill.level}
                              onChange={(e) => setNewSkill({ ...newSkill, level: e.target.value })}
                            />
                          </div>
                          <button
                            type="submit"
                            className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer"
                          >
                            Add Skill
                          </button>
                        </form>

                        <div className="space-y-2">
                          {portfolio.skills.map((s) => (
                            <div
                              key={s.id}
                              className="glass-panel rounded-xl px-4 py-2.5 flex items-center justify-between"
                            >
                              <div className="text-xs">
                                <span className="text-white font-medium">{s.name}</span>
                                <span className="ml-2 font-mono-tech text-[10px] text-white/45">
                                  {s.category} · {s.level}%
                                </span>
                              </div>
                              <button
                                onClick={() =>
                                  updateSection('skills', (prev) =>
                                    prev.filter((item) => item.id !== s.id)
                                  )
                                }
                                className="text-white/40 hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <form onSubmit={handleAddExp} className="glass-panel rounded-2xl p-5 space-y-3">
                          <h3 className="font-display text-xl uppercase text-white">
                            Add Experience
                          </h3>
                          <input
                            className={inputCls}
                            placeholder="Role Title"
                            value={newExp.role}
                            onChange={(e) => setNewExp({ ...newExp, role: e.target.value })}
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <input
                              className={inputCls}
                              placeholder="Company / School"
                              value={newExp.company}
                              onChange={(e) => setNewExp({ ...newExp, company: e.target.value })}
                            />
                            <input
                              className={inputCls}
                              placeholder="Period"
                              value={newExp.period}
                              onChange={(e) => setNewExp({ ...newExp, period: e.target.value })}
                            />
                          </div>
                          <textarea
                            rows={2}
                            className={inputCls}
                            placeholder="Summary..."
                            value={newExp.summary}
                            onChange={(e) => setNewExp({ ...newExp, summary: e.target.value })}
                          />
                          <button
                            type="submit"
                            className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer"
                          >
                            Add Entry
                          </button>
                        </form>

                        <div className="space-y-2.5">
                          {portfolio.experience.map((ex) => (
                            <div
                              key={ex.id}
                              className="glass-panel rounded-xl px-4 py-3 flex items-start justify-between gap-2"
                            >
                              <div>
                                <p className="text-xs font-semibold text-white">{ex.role}</p>
                                <p className="text-[11px] text-[var(--accent-bright)]">
                                  {ex.company} · {ex.period}
                                </p>
                              </div>
                              <button
                                onClick={() =>
                                  updateSection('experience', (prev) =>
                                    prev.filter((item) => item.id !== ex.id)
                                  )
                                }
                                className="text-white/40 hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── AI CHATBOT CONTROL ── */}
                  {activeTab === 'chatbot' && (
                    <div className="space-y-6">
                      <div className="glass-panel rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h3 className="font-display text-xl uppercase text-white">
                            Chatbot Configuration
                          </h3>
                          <span
                            className={`px-3 py-1 rounded-full font-mono-tech text-[10px] border ${
                              backendHealth.online
                                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                                : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                            }`}
                          >
                            {backendHealth.online
                              ? `Spring Boot Online (${backendHealth.provider})`
                              : 'Backend Offline · Local Fallback Active'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className={labelCls}>Bot Display Name</label>
                            <input
                              className={inputCls}
                              value={portfolio.chatbot.botName}
                              onChange={(e) =>
                                updateSection('chatbot', (p) => ({ ...p, botName: e.target.value }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Spring Boot API Base URL</label>
                            <input
                              className={inputCls}
                              value={portfolio.chatbot.apiBaseUrl}
                              onChange={(e) =>
                                updateSection('chatbot', (p) => ({
                                  ...p,
                                  apiBaseUrl: e.target.value,
                                }))
                              }
                              placeholder="http://localhost:8080"
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelCls}>Welcome Message</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={portfolio.chatbot.welcomeMessage}
                            onChange={(e) =>
                              updateSection('chatbot', (p) => ({
                                ...p,
                                welcomeMessage: e.target.value,
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>System Prompt (sent to Spring Boot AI)</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={portfolio.chatbot.systemPrompt}
                            onChange={(e) =>
                              updateSection('chatbot', (p) => ({
                                ...p,
                                systemPrompt: e.target.value,
                              }))
                            }
                          />
                        </div>
                      </div>

                      {/* Custom FAQ Knowledge Base */}
                      <form
                        onSubmit={handleAddFaq}
                        className="glass-panel-accent rounded-2xl p-5 space-y-3"
                      >
                        <h3 className="font-display text-xl uppercase text-white">
                          Train Custom Q&amp;A Rule
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            className={inputCls}
                            placeholder="Keywords (comma-separated, e.g. aws, cert, cloud)"
                            value={newFaq.keywords}
                            onChange={(e) => setNewFaq({ ...newFaq, keywords: e.target.value })}
                          />
                          <input
                            className={inputCls}
                            placeholder="Sample Question"
                            value={newFaq.question}
                            onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
                          />
                        </div>
                        <textarea
                          rows={2}
                          className={inputCls}
                          placeholder="Exact answer the AI should return..."
                          value={newFaq.answer}
                          onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                        />
                        <button
                          type="submit"
                          className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer"
                        >
                          Save Rule
                        </button>

                        <div className="pt-3 space-y-2">
                          {(portfolio.chatbot.customFaqs || []).map((faq) => (
                            <div
                              key={faq.id}
                              className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-start justify-between gap-3"
                            >
                              <div className="text-xs">
                                <p className="font-mono-tech text-[10px] text-[var(--accent-bright)]">
                                  Keywords: {faq.keywords}
                                </p>
                                <p className="text-white/80 mt-1">{faq.answer}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  updateSection('chatbot', (p) => ({
                                    ...p,
                                    customFaqs: (p.customFaqs || []).filter(
                                      (f) => f.id !== faq.id
                                    ),
                                  }))
                                }
                                className="text-white/40 hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </form>

                      {/* Conversation Logs */}
                      <div className="glass-panel rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-display text-xl uppercase text-white">
                            Recent Chat Logs
                          </h3>
                          <button
                            onClick={async () => {
                              clearLocalChatLogs();
                              await clearBackendChatHistory(portfolio.chatbot.apiBaseUrl);
                              setBackendLogs([]);
                              showToast('Chat logs cleared.');
                            }}
                            className="text-[11px] font-mono-tech text-red-300/80 hover:text-red-300 cursor-pointer"
                          >
                            Clear Logs
                          </button>
                        </div>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {[...backendLogs, ...localChatLogs].length === 0 ? (
                            <p className="text-xs text-white/40">No conversations logged yet.</p>
                          ) : (
                            [...backendLogs, ...localChatLogs].slice(0, 20).map((log, i) => (
                              <div
                                key={log.id || i}
                                className="p-3 rounded-xl bg-black/40 border border-white/10 text-xs space-y-1"
                              >
                                <div className="flex justify-between font-mono-tech text-[10px] text-white/40">
                                  <span>{log.source || 'spring-boot'}</span>
                                  <span>{log.timestamp?.slice(11, 19) || ''}</span>
                                </div>
                                <p className="text-white">
                                  <strong className="text-[var(--accent-bright)]">User:</strong>{' '}
                                  {log.userMessage}
                                </p>
                                <p className="text-white/65 line-clamp-2">
                                  <strong className="text-emerald-300">Bot:</strong> {log.botReply}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── UNANSWERED AI QUESTIONS ── */}
                  {activeTab === 'unanswered' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div>
                          <h3 className="font-display text-2xl uppercase text-white">
                            Unanswered Questions ({allUnanswered.length})
                          </h3>
                          <p className="font-mono-tech text-[10px] text-white/50 mt-0.5">
                            Questions visitors asked that the AI knowledge base didn&apos;t cover yet. Add an answer below to teach the chatbot immediately.
                          </p>
                        </div>
                        <button
                          onClick={refreshBackend}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/75 hover:text-white cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Refresh
                        </button>
                      </div>

                      {allUnanswered.length === 0 ? (
                        <div className="glass-panel rounded-2xl p-10 text-center text-xs text-white/45">
                          No unanswered questions yet — your AI assistant has covered everything asked so far.
                        </div>
                      ) : (
                        allUnanswered.map((item) => {
                          const isPending = item.status === 'pending';
                          const isEditing = answeringId === item.id;
                          return (
                            <div
                              key={item.id}
                              className={`rounded-2xl p-5 border space-y-3 ${
                                isPending
                                  ? 'glass-panel-accent border-amber-500/40'
                                  : 'glass-panel border-white/10 opacity-75'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span
                                      className={`px-2 py-0.5 rounded-md font-mono-tech text-[10px] uppercase font-semibold ${
                                        isPending
                                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                      }`}
                                    >
                                      {isPending ? 'Pending' : 'Resolved'}
                                    </span>
                                    <span className="font-mono-tech text-[10px] text-white/40">
                                      {item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}
                                    </span>
                                  </div>
                                  <p className="text-sm font-semibold text-white mt-2">
                                    &ldquo;{item.question}&rdquo;
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {isPending && (
                                    <button
                                      onClick={() => {
                                        setAnsweringId(isEditing ? null : item.id);
                                        setAnswerDraft({ keywords: '', answer: '' });
                                      }}
                                      className="px-3 py-1.5 rounded-lg bg-[rgba(var(--accent-rgb),0.15)] border border-[rgba(var(--accent-rgb),0.4)] text-[11px] font-semibold text-[var(--accent-bright)] cursor-pointer"
                                    >
                                      {isEditing ? 'Cancel' : 'Answer & Train'}
                                    </button>
                                  )}
                                  {isPending && (
                                    <button
                                      onClick={() => handleResolveUnanswered(item, false)}
                                      className="px-2.5 py-1.5 rounded-lg border border-white/15 text-[11px] text-white/75 hover:text-white cursor-pointer"
                                    >
                                      Mark Done
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteUnanswered(item)}
                                    className="p-1.5 rounded-lg border border-white/10 text-white/45 hover:text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {isEditing && (
                                <div className="pt-3 border-t border-white/10 space-y-2.5">
                                  <input
                                    className={inputCls}
                                    placeholder="Trigger keywords (optional, comma-separated)"
                                    value={answerDraft.keywords}
                                    onChange={(e) =>
                                      setAnswerDraft((d) => ({ ...d, keywords: e.target.value }))
                                    }
                                  />
                                  <textarea
                                    rows={3}
                                    className={inputCls}
                                    placeholder="Type the accurate answer to teach your AI assistant..."
                                    value={answerDraft.answer}
                                    onChange={(e) =>
                                      setAnswerDraft((d) => ({ ...d, answer: e.target.value }))
                                    }
                                  />
                                  <button
                                    onClick={() => handleResolveUnanswered(item, true)}
                                    className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer"
                                  >
                                    Save Answer &amp; Train AI
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* ── INBOX ── */}
                  {activeTab === 'inbox' && (
                    <div className="space-y-4">
                      <h3 className="font-display text-2xl uppercase text-white">
                        Contact Messages ({messages.length})
                      </h3>
                      {messages.length === 0 ? (
                        <div className="glass-panel rounded-2xl p-10 text-center text-xs text-white/45">
                          Inbox is empty. Messages submitted via the Contact form will appear here.
                        </div>
                      ) : (
                        messages.map((m) => (
                          <div
                            key={m.id}
                            className={`rounded-2xl p-5 border transition-colors ${
                              m.read
                                ? 'glass-panel border-white/10'
                                : 'glass-panel-accent border-[rgba(var(--accent-rgb),0.45)]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div>
                                <div className="flex items-center gap-2">
                                  {!m.read && (
                                    <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                                  )}
                                  <h4 className="text-sm font-semibold text-white">{m.subject}</h4>
                                </div>
                                <p className="font-mono-tech text-[11px] text-[var(--accent-bright)] mt-0.5">
                                  {m.name} · {m.email}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  onClick={() => markMessageRead(m.id, !m.read)}
                                  className="px-2.5 py-1 rounded-lg border border-white/15 text-[11px] text-white/75 hover:text-white cursor-pointer"
                                >
                                  {m.read ? 'Mark Unread' : 'Mark Read'}
                                </button>
                                <button
                                  onClick={() => deleteMessage(m.id)}
                                  className="p-1.5 rounded-lg border border-white/10 text-white/45 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="mt-3 text-xs leading-relaxed text-white/75">{m.body}</p>
                            <p className="mt-2 font-mono-tech text-[10px] text-white/35">
                              {new Date(m.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* ── SETTINGS ── */}
                  {activeTab === 'settings' && (
                    <div className="space-y-6 max-w-2xl">
                      <div className="glass-panel rounded-2xl p-5 space-y-4">
                        <h3 className="font-display text-xl uppercase text-white">
                          Accent Theme Preset
                        </h3>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {ACCENT_PRESETS.map((preset) => {
                            const selected = portfolio.brand.accentId === preset.id;
                            return (
                              <button
                                key={preset.id}
                                onClick={() => {
                                  updateSection('brand', (p) => ({ ...p, accentId: preset.id }));
                                  showToast(`Theme switched to ${preset.name}.`);
                                }}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                                  selected
                                    ? 'border-white/50 bg-white/10'
                                    : 'border-white/10 bg-black/40 hover:border-white/25'
                                }`}
                              >
                                <span
                                  className="block w-full h-7 rounded-lg mb-2"
                                  style={{
                                    background: `linear-gradient(135deg, ${preset.bright}, ${preset.deep})`,
                                  }}
                                />
                                <span className="text-[11px] font-medium text-white/85">
                                  {preset.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="glass-panel rounded-2xl p-5 space-y-3">
                        <h3 className="font-display text-xl uppercase text-white">
                          Social &amp; Contact Links
                        </h3>
                        {['email', 'phone', 'github', 'linkedin', 'twitter'].map((key) => (
                          <div key={key}>
                            <label className={labelCls}>{key}</label>
                            <input
                              className={inputCls}
                              value={portfolio.socials[key] || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateSection('socials', (p) => ({ ...p, [key]: val }));
                                if (key === 'email' || key === 'phone') {
                                  updateSection('about', (a) => ({ ...a, [key]: val }));
                                }
                              }}
                            />
                          </div>
                        ))}
                      </div>

                      <form
                        onSubmit={handleUpdateCredentials}
                        autoComplete="off"
                        className="glass-panel rounded-2xl p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <h3 className="font-display text-xl uppercase text-white">
                            Admin Credentials
                          </h3>
                          <span className="font-mono-tech text-[10px] text-white/50">
                            Active user: <span className="text-[var(--accent-bright)]">{adminAuth.username}</span>
                          </span>
                        </div>
                        <p className="font-mono-tech text-[10px] text-amber-300/80">
                          Note: Stored locally in browser for demo CMS access. For production multi-user security, protect admin routes with Spring Security / JWT.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          <div>
                            <label className={labelCls}>Admin Username</label>
                            <input
                              type="text"
                              autoComplete="off"
                              className={inputCls}
                              placeholder="Admin Username"
                              value={credForm.username}
                              onChange={(e) => {
                                setCredForm({ ...credForm, username: e.target.value });
                                if (credFeedback) setCredFeedback(null);
                              }}
                            />
                          </div>

                          <div>
                            <label className={labelCls}>Current Password</label>
                            <div className="relative">
                              <input
                                type={showCredPass.current ? 'text' : 'password'}
                                autoComplete="current-password"
                                className={`${inputCls} pr-10`}
                                placeholder="Enter current password"
                                value={credForm.currentPassword}
                                onChange={(e) => {
                                  setCredForm({ ...credForm, currentPassword: e.target.value });
                                  if (credFeedback) setCredFeedback(null);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setShowCredPass((p) => ({ ...p, current: !p.current }))
                                }
                                aria-label="Toggle current password visibility"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/50 hover:text-white cursor-pointer"
                              >
                                {showCredPass.current ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className={labelCls}>New Password</label>
                            <div className="relative">
                              <input
                                type={showCredPass.next ? 'text' : 'password'}
                                autoComplete="new-password"
                                className={`${inputCls} pr-10`}
                                placeholder="At least 4 characters"
                                value={credForm.newPassword}
                                onChange={(e) => {
                                  setCredForm({ ...credForm, newPassword: e.target.value });
                                  if (credFeedback) setCredFeedback(null);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => setShowCredPass((p) => ({ ...p, next: !p.next }))}
                                aria-label="Toggle new password visibility"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/50 hover:text-white cursor-pointer"
                              >
                                {showCredPass.next ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className={labelCls}>Confirm New Password</label>
                            <div className="relative">
                              <input
                                type={showCredPass.confirm ? 'text' : 'password'}
                                autoComplete="new-password"
                                className={`${inputCls} pr-10`}
                                placeholder="Re-enter new password"
                                value={credForm.confirmPassword}
                                onChange={(e) => {
                                  setCredForm({ ...credForm, confirmPassword: e.target.value });
                                  if (credFeedback) setCredFeedback(null);
                                }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setShowCredPass((p) => ({ ...p, confirm: !p.confirm }))
                                }
                                aria-label="Toggle confirm password visibility"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/50 hover:text-white cursor-pointer"
                              >
                                {showCredPass.confirm ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        {credFeedback && (
                          <div
                            className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
                              credFeedback.type === 'success'
                                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                                : 'bg-red-500/10 border-red-500/35 text-red-300'
                            }`}
                          >
                            {credFeedback.text}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="submit"
                            className="btn-accent-glow px-5 py-2.5 rounded-xl text-xs font-bold uppercase text-white cursor-pointer"
                          >
                            Update Login
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resetAdminCredentials();
                              setCredForm({
                                username: 'admin',
                                currentPassword: '',
                                newPassword: '',
                                confirmPassword: '',
                              });
                              setCredFeedback({
                                type: 'success',
                                text: 'Credentials reset to default.',
                              });
                              showToast('Credentials reset.');
                            }}
                            className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:border-white/35 text-xs text-white/75 hover:text-white cursor-pointer"
                          >
                            Reset to Default
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

