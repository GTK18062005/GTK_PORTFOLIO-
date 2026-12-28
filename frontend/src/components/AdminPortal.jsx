import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  Award,
  Bot,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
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
import { apiClearChatHistory, apiReindexRag, apiTestMail } from '../services/apiClient';
import {
  checkBackendHealth,
  fetchBackendChatHistory,
} from '../services/chatService';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Hero & Profile', icon: User },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'skills', label: 'Skills & Exp', icon: Briefcase },
  { id: 'awards', label: 'Awards & Certs', icon: Award },
  { id: 'chatbot', label: 'AI Chatbot', icon: Bot },
  { id: 'unanswered', label: 'Unanswered', icon: HelpCircle },
  { id: 'inbox', label: 'Inbox', icon: Mail },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PROJECT_CATEGORIES = [
  'Backend',
  'Microservices',
  'Full Stack',
  'AI / Automation',
  'Deep Learning',
  'AI / ML',
  'Cloud / Backend',
];

const SKILL_CATEGORIES = [
  'Languages & Core',
  'Backend & Microservices',
  'Frontend & Databases',
  'AI, ML & Research',
  'Tools & Cloud',
];

const EMPTY_PROJECT = {
  title: '',
  category: 'Backend',
  status: 'Completed',
  year: String(new Date().getFullYear()),
  featured: true,
  summary: '',
  description: '',
  techText: 'Java, Spring Boot, React',
  metrics: '',
  liveUrl: '',
  repoUrl: '',
};

const EMPTY_ADDITIONAL = {
  title: '',
  description: '',
  tech: '',
  repoUrl: '',
};

const EMPTY_SKILL = {
  name: '',
  category: 'Backend & Microservices',
  level: 85,
};

const EMPTY_EXP = {
  role: '',
  company: '',
  period: '2026 — Present',
  location: 'Remote',
  summary: '',
  bulletsText: '',
};

const EMPTY_ACHIEVEMENT = {
  title: '',
  meta: '',
  description: '',
};

const EMPTY_CERT = {
  title: '',
  issuer: '',
  credentialUrl: '',
};

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/12 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)] disabled:opacity-50';
const labelCls =
  'block font-mono-tech text-[10px] uppercase tracking-[0.16em] text-white/50 mb-1.5';

function buildProfileDraft(portfolio) {
  return {
    brand: {
      initials: portfolio.brand?.initials || 'TK',
      name: portfolio.brand?.name || '',
      shortName: portfolio.brand?.shortName || '',
      fullName: portfolio.brand?.fullName || '',
    },
    hero: {
      eyebrow: portfolio.hero?.eyebrow || '',
      headlineLine1: portfolio.hero?.headlineLine1 || '',
      headlineLine2: portfolio.hero?.headlineLine2 || '',
      headlineLine3: portfolio.hero?.headlineLine3 || '',
      subtitle: portfolio.hero?.subtitle || '',
      availability: portfolio.hero?.availability || '',
      resumeUrl: portfolio.hero?.resumeUrl || '',
      portraitUrl: portfolio.hero?.portraitUrl || '/hero-portrait.jpg',
    },
    about: {
      heading: portfolio.about?.heading || '',
      bio: portfolio.about?.bio || '',
      location: portfolio.about?.location || '',
      preferredLocations: portfolio.about?.preferredLocations || '',
    },
    stats: Array.isArray(portfolio.stats) ? portfolio.stats.map((s) => ({ ...s })) : [],
    techStripText: Array.isArray(portfolio.techStrip) ? portfolio.techStrip.join(', ') : '',
    targetRolesText: Array.isArray(portfolio.targetRoles) ? portfolio.targetRoles.join(', ') : '',
  };
}

function buildChatbotDraft(chatbot) {
  return {
    botName: chatbot?.botName || '',
    tagline: chatbot?.tagline || '',
    welcomeMessage: chatbot?.welcomeMessage || '',
    systemPrompt: chatbot?.systemPrompt || '',
    quickPromptsText: Array.isArray(chatbot?.quickPrompts)
      ? chatbot.quickPrompts.join('\n')
      : '',
  };
}

export default function AdminPortal() {
  const {
    apiBaseUrl,
    portfolio,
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
    loadMessagesPage,
    markMessageReadDb,
    deleteMessageDb,
    unansweredQuestions,
    pendingUnansweredCount,
    refreshUnansweredDb,
    resolveUnansweredDb,
    deleteUnansweredDb,
    localChatLogs,
    clearLocalChatLogs,
    adminUsername,
    isAdminAuthenticated,
    loginAdmin,
    logoutAdmin,
    updateAdminCredentialsDb,
    isAdminOpen,
    setIsAdminOpen,
  } = usePortfolio();

  const [activeTab, setActiveTab] = useState('overview');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [toast, setToast] = useState(null); // { type: 'success'|'error', text: string }
  const [busyKey, setBusyKey] = useState('');

  const [backendHealth, setBackendHealth] = useState({
    online: false,
    provider: 'checking',
    supabaseConnected: false,
    mailConfigured: false,
    mailProvider: 'checking',
    databaseTables: null,
  });
  const [backendLogs, setBackendLogs] = useState([]);
  const [reindexMsg, setReindexMsg] = useState(null);
  const [mailTestMsg, setMailTestMsg] = useState(null);

  // Draft states for explicit DB save buttons
  const [profileDraft, setProfileDraft] = useState(() => buildProfileDraft(portfolio));
  const [chatbotDraft, setChatbotDraft] = useState(() => buildChatbotDraft(portfolio.chatbot));
  const [socialsDraft, setSocialsDraft] = useState(() => ({ ...(portfolio.socials || {}) }));

  // Projects CRUD
  const [projectSearch, setProjectSearch] = useState('');
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT);

  // Additional projects CRUD
  const [editingAdditionalId, setEditingAdditionalId] = useState(null);
  const [additionalForm, setAdditionalForm] = useState(EMPTY_ADDITIONAL);

  // Skills CRUD
  const [editingSkillId, setEditingSkillId] = useState(null);
  const [skillForm, setSkillForm] = useState(EMPTY_SKILL);

  // Experience CRUD
  const [editingExpId, setEditingExpId] = useState(null);
  const [expForm, setExpForm] = useState(EMPTY_EXP);

  // Achievements CRUD
  const [editingAchId, setEditingAchId] = useState(null);
  const [achForm, setAchForm] = useState(EMPTY_ACHIEVEMENT);

  // Certifications CRUD
  const [editingCertId, setEditingCertId] = useState(null);
  const [certForm, setCertForm] = useState(EMPTY_CERT);

  // FAQ draft
  const [newFaq, setNewFaq] = useState({ keywords: '', question: '', answer: '' });

  // Unanswered draft
  const [answeringId, setAnsweringId] = useState(null);
  const [answerDraft, setAnswerDraft] = useState({ keywords: '', answer: '' });

  // Admin credentials form
  const [credForm, setCredForm] = useState({
    username: '',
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

  const notify = (text, type = 'success') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  };

  // Hydrate drafts whenever Admin opens
  useEffect(() => {
    if (isAdminOpen) {
      setProfileDraft(buildProfileDraft(portfolio));
      setChatbotDraft(buildChatbotDraft(portfolio.chatbot));
      setSocialsDraft({ ...(portfolio.socials || {}) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminOpen]);

  useEffect(() => {
    setCredForm((prev) => ({ ...prev, username: adminUsername || '' }));
  }, [adminUsername, isAdminOpen]);

  const refreshAllAdminData = async () => {
    setBusyKey('refresh-all');
    const [health] = await Promise.all([
      checkBackendHealth(apiBaseUrl),
      refreshPortfolioFromDb(),
      refreshUnansweredDb(),
      loadMessagesPage(messagesPage.page || 0, 10),
    ]);
    setBackendHealth(health);
    if (health.online) {
      const history = await fetchBackendChatHistory(apiBaseUrl);
      if (Array.isArray(history)) setBackendLogs(history);
    }
    setBusyKey('');
  };

  const refreshHealthAndLogs = async () => {
    const health = await checkBackendHealth(apiBaseUrl);
    setBackendHealth(health);
    if (health.online) {
      const history = await fetchBackendChatHistory(apiBaseUrl);
      if (Array.isArray(history)) setBackendLogs(history);
    }
  };

  useEffect(() => {
    if (isAdminOpen && isAdminAuthenticated) {
      refreshAllAdminData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminOpen, isAdminAuthenticated]);

  // ─── Auth handlers ────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginUser.trim() || !loginPass) {
      setLoginError('Please enter both username and password.');
      return;
    }
    setIsLoggingIn(true);
    setLoginError('');
    const res = await loginAdmin(loginUser.trim(), loginPass);
    setIsLoggingIn(false);
    if (res.ok) {
      setLoginPass('');
      notify('Signed in to database console.');
    } else {
      setLoginError(res.error || 'Invalid username or password.');
    }
  };

  const handleUpdateCredentials = async (e) => {
    e.preventDefault();
    setCredFeedback(null);

    const nextUser = credForm.username.trim();
    if (!nextUser) {
      setCredFeedback({ type: 'error', text: 'Username cannot be empty.' });
      return;
    }
    if (!credForm.currentPassword) {
      setCredFeedback({ type: 'error', text: 'Enter your current password to confirm changes.' });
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

    setBusyKey('creds');
    const res = await updateAdminCredentialsDb(
      credForm.currentPassword,
      nextUser,
      credForm.newPassword
    );
    setBusyKey('');

    if (res.ok) {
      setCredForm({
        username: res.username || nextUser,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setCredFeedback({
        type: 'success',
        text: `Updated in database. Active login is now "${res.username || nextUser}".`,
      });
      notify('Admin credentials saved to database.');
    } else {
      setCredFeedback({ type: 'error', text: res.error || 'Could not update credentials.' });
    }
  };

  // ─── Backup / Import / Reset ──────────────────────────────────────────────
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(portfolio, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-db-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Backup exported as JSON.');
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setBusyKey('import');
        const res = await importPortfolioDb(parsed);
        setBusyKey('');
        if (res.ok) {
          setProfileDraft(buildProfileDraft(res.data?.portfolio || parsed));
          setChatbotDraft(buildChatbotDraft((res.data?.portfolio || parsed).chatbot));
          setSocialsDraft({ ...((res.data?.portfolio || parsed).socials || {}) });
          notify('Imported JSON and saved all tables to database.');
        } else {
          notify(res.error || 'Database import failed.', 'error');
        }
      } catch {
        notify('Invalid JSON file.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDb = async () => {
    if (!window.confirm('Reset all database tables back to the default portfolio seed?')) return;
    setBusyKey('reset');
    const res = await resetPortfolioDb();
    setBusyKey('');
    if (res.ok) {
      const fresh = res.data || portfolio;
      setProfileDraft(buildProfileDraft(fresh));
      setChatbotDraft(buildChatbotDraft(fresh.chatbot));
      setSocialsDraft({ ...(fresh.socials || {}) });
      notify('Database reset to default seed.');
    } else {
      notify(res.error || 'Failed to reset database.', 'error');
    }
  };

  // ─── Profile Save ─────────────────────────────────────────────────────────
  const handlePortraitUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setProfileDraft((d) => ({
        ...d,
        hero: { ...d.hero, portraitUrl: String(reader.result) },
      }));
      notify('Portrait loaded — click "Save Profile to Database" to persist.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setBusyKey('profile');
    const techStrip = profileDraft.techStripText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const targetRoles = profileDraft.targetRolesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      brand: { ...portfolio.brand, ...profileDraft.brand },
      hero: { ...portfolio.hero, ...profileDraft.hero },
      about: { ...portfolio.about, ...profileDraft.about },
      stats: profileDraft.stats,
      techStrip,
      targetRoles,
    };

    const res = await saveProfileToDb(payload);
    setBusyKey('');
    if (res.ok) {
      notify('Hero & Profile saved to database.');
    } else {
      notify(res.error || 'Failed to save profile.', 'error');
    }
  };

  // ─── Projects CRUD ────────────────────────────────────────────────────────
  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!projectForm.title.trim() || !projectForm.summary.trim()) {
      notify('Project title and summary are required.', 'error');
      return;
    }
    const payload = {
      title: projectForm.title.trim(),
      category: projectForm.category,
      status: projectForm.status.trim() || 'Completed',
      year: projectForm.year.trim() || String(new Date().getFullYear()),
      featured: Boolean(projectForm.featured),
      summary: projectForm.summary.trim(),
      description: (projectForm.description || projectForm.summary).trim(),
      tech: projectForm.techText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      metrics: projectForm.metrics.trim(),
      liveUrl: projectForm.liveUrl.trim() || projectForm.repoUrl.trim() || '#',
      repoUrl: projectForm.repoUrl.trim() || '#',
    };

    setBusyKey('project');
    const res = editingProjectId
      ? await updateProjectDb(editingProjectId, payload)
      : await createProjectDb(payload);
    setBusyKey('');

    if (res.ok) {
      setEditingProjectId(null);
      setProjectForm(EMPTY_PROJECT);
      notify(editingProjectId ? 'Project updated in database.' : 'Project saved to database.');
    } else {
      notify(res.error || 'Failed to save project.', 'error');
    }
  };

  const handleStartEditProject = (p) => {
    setEditingProjectId(p.id);
    setProjectForm({
      title: p.title || '',
      category: p.category || 'Backend',
      status: p.status || '',
      year: p.year || String(new Date().getFullYear()),
      featured: p.featured !== false,
      summary: p.summary || '',
      description: p.description || p.summary || '',
      techText: Array.isArray(p.tech) ? p.tech.join(', ') : p.tech || '',
      metrics: p.metrics || '',
      liveUrl: p.liveUrl && p.liveUrl !== '#' ? p.liveUrl : '',
      repoUrl: p.repoUrl && p.repoUrl !== '#' ? p.repoUrl : '',
    });
  };

  const handleDeleteProject = async (id) => {
    if (!window.confirm('Delete this project from the database?')) return;
    setBusyKey(`del-p-${id}`);
    const res = await deleteProjectDb(id);
    setBusyKey('');
    if (res.ok) {
      if (editingProjectId === id) {
        setEditingProjectId(null);
        setProjectForm(EMPTY_PROJECT);
      }
      notify('Project deleted from database.');
    } else {
      notify(res.error || 'Delete failed.', 'error');
    }
  };

  // ─── Additional Projects CRUD ─────────────────────────────────────────────
  const handleSaveAdditional = async (e) => {
    e.preventDefault();
    if (!additionalForm.title.trim()) {
      notify('Additional project title is required.', 'error');
      return;
    }
    const payload = {
      title: additionalForm.title.trim(),
      description: additionalForm.description.trim(),
      tech: additionalForm.tech.trim(),
      repoUrl: additionalForm.repoUrl.trim(),
    };
    setBusyKey('additional');
    const res = editingAdditionalId
      ? await updateAdditionalDb(editingAdditionalId, payload)
      : await createAdditionalDb(payload);
    setBusyKey('');
    if (res.ok) {
      setEditingAdditionalId(null);
      setAdditionalForm(EMPTY_ADDITIONAL);
      notify(editingAdditionalId ? 'Additional project updated.' : 'Additional project added.');
    } else {
      notify(res.error || 'Failed to save additional project.', 'error');
    }
  };

  const handleDeleteAdditional = async (id) => {
    setBusyKey(`del-ap-${id}`);
    const res = await deleteAdditionalDb(id);
    setBusyKey('');
    if (res.ok) {
      if (editingAdditionalId === id) {
        setEditingAdditionalId(null);
        setAdditionalForm(EMPTY_ADDITIONAL);
      }
      notify('Additional project deleted.');
    } else {
      notify(res.error || 'Delete failed.', 'error');
    }
  };

  // ─── Skills CRUD ──────────────────────────────────────────────────────────
  const handleSaveSkill = async (e) => {
    e.preventDefault();
    if (!skillForm.name.trim()) {
      notify('Enter a skill name first.', 'error');
      return;
    }
    const payload = {
      name: skillForm.name.trim(),
      category: skillForm.category,
      level: Math.max(10, Math.min(100, Number(skillForm.level) || 80)),
    };
    setBusyKey('skill');
    const res = editingSkillId
      ? await updateSkillDb(editingSkillId, payload)
      : await createSkillDb(payload);
    setBusyKey('');
    if (res.ok) {
      setEditingSkillId(null);
      setSkillForm({ ...EMPTY_SKILL, category: payload.category });
      notify(editingSkillId ? 'Skill updated in database.' : 'Skill added to database.');
    } else {
      notify(res.error || 'Failed to save skill.', 'error');
    }
  };

  const handleDeleteSkill = async (id) => {
    setBusyKey(`del-sk-${id}`);
    const res = await deleteSkillDb(id);
    setBusyKey('');
    if (res.ok) {
      if (editingSkillId === id) {
        setEditingSkillId(null);
        setSkillForm(EMPTY_SKILL);
      }
      notify('Skill deleted from database.');
    } else {
      notify(res.error || 'Delete failed.', 'error');
    }
  };

  // ─── Experience CRUD ──────────────────────────────────────────────────────
  const handleSaveExp = async (e) => {
    e.preventDefault();
    if (!expForm.role.trim() || !expForm.company.trim()) {
      notify('Role and company/institution are required.', 'error');
      return;
    }
    const bullets = expForm.bulletsText
      .split('\n')
      .map((b) => b.trim())
      .filter(Boolean);
    const payload = {
      role: expForm.role.trim(),
      company: expForm.company.trim(),
      period: expForm.period.trim(),
      location: expForm.location.trim(),
      summary: expForm.summary.trim(),
      bullets,
    };
    setBusyKey('exp');
    const res = editingExpId
      ? await updateExperienceDb(editingExpId, payload)
      : await createExperienceDb(payload);
    setBusyKey('');
    if (res.ok) {
      setEditingExpId(null);
      setExpForm(EMPTY_EXP);
      notify(editingExpId ? 'Experience updated in database.' : 'Experience added to database.');
    } else {
      notify(res.error || 'Failed to save experience.', 'error');
    }
  };

  const handleStartEditExp = (ex) => {
    setEditingExpId(ex.id);
    setExpForm({
      role: ex.role || '',
      company: ex.company || '',
      period: ex.period || '',
      location: ex.location || '',
      summary: ex.summary || '',
      bulletsText: Array.isArray(ex.bullets) ? ex.bullets.join('\n') : '',
    });
  };

  const handleDeleteExp = async (id) => {
    setBusyKey(`del-ex-${id}`);
    const res = await deleteExperienceDb(id);
    setBusyKey('');
    if (res.ok) {
      if (editingExpId === id) {
        setEditingExpId(null);
        setExpForm(EMPTY_EXP);
      }
      notify('Experience deleted from database.');
    } else {
      notify(res.error || 'Delete failed.', 'error');
    }
  };

  // ─── Achievements CRUD ────────────────────────────────────────────────────
  const handleSaveAchievement = async (e) => {
    e.preventDefault();
    if (!achForm.title.trim()) {
      notify('Achievement title is required.', 'error');
      return;
    }
    const payload = {
      title: achForm.title.trim(),
      meta: achForm.meta.trim(),
      description: achForm.description.trim(),
    };
    setBusyKey('ach');
    const res = editingAchId
      ? await updateAchievementDb(editingAchId, payload)
      : await createAchievementDb(payload);
    setBusyKey('');
    if (res.ok) {
      setEditingAchId(null);
      setAchForm(EMPTY_ACHIEVEMENT);
      notify(editingAchId ? 'Achievement updated.' : 'Achievement saved to database.');
    } else {
      notify(res.error || 'Failed to save achievement.', 'error');
    }
  };

  const handleDeleteAchievement = async (id) => {
    setBusyKey(`del-ac-${id}`);
    const res = await deleteAchievementDb(id);
    setBusyKey('');
    if (res.ok) {
      if (editingAchId === id) {
        setEditingAchId(null);
        setAchForm(EMPTY_ACHIEVEMENT);
      }
      notify('Achievement deleted.');
    } else {
      notify(res.error || 'Delete failed.', 'error');
    }
  };

  // ─── Certifications CRUD ──────────────────────────────────────────────────
  const handleSaveCert = async (e) => {
    e.preventDefault();
    if (!certForm.title.trim() || !certForm.issuer.trim()) {
      notify('Certificate title and issuer are required.', 'error');
      return;
    }
    const payload = {
      title: certForm.title.trim(),
      issuer: certForm.issuer.trim(),
      credentialUrl: certForm.credentialUrl.trim(),
    };
    setBusyKey('cert');
    const res = editingCertId
      ? await updateCertificationDb(editingCertId, payload)
      : await createCertificationDb(payload);
    setBusyKey('');
    if (res.ok) {
      setEditingCertId(null);
      setCertForm(EMPTY_CERT);
      notify(editingCertId ? 'Certification updated.' : 'Certification saved to database.');
    } else {
      notify(res.error || 'Failed to save certification.', 'error');
    }
  };

  const handleDeleteCert = async (id) => {
    setBusyKey(`del-c-${id}`);
    const res = await deleteCertificationDb(id);
    setBusyKey('');
    if (res.ok) {
      if (editingCertId === id) {
        setEditingCertId(null);
        setCertForm(EMPTY_CERT);
      }
      notify('Certification deleted.');
    } else {
      notify(res.error || 'Delete failed.', 'error');
    }
  };

  // ─── Chatbot Config & Custom FAQs ─────────────────────────────────────────
  const handleSaveChatbotConfig = async (e) => {
    e.preventDefault();
    const quickPrompts = chatbotDraft.quickPromptsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    setBusyKey('chatbot');
    const res = await saveProfileToDb({
      chatbot: {
        ...portfolio.chatbot,
        botName: chatbotDraft.botName.trim(),
        tagline: chatbotDraft.tagline.trim(),
        welcomeMessage: chatbotDraft.welcomeMessage.trim(),
        systemPrompt: chatbotDraft.systemPrompt.trim(),
        quickPrompts,
      },
    });
    setBusyKey('');
    if (res.ok) {
      notify('Chatbot configuration saved to database.');
    } else {
      notify(res.error || 'Failed to save chatbot configuration.', 'error');
    }
  };

  const handleReindexRag = async () => {
    setBusyKey('reindex');
    setReindexMsg(null);
    const res = await apiReindexRag(apiBaseUrl);
    setBusyKey('');
    if (res.ok) {
      setReindexMsg({ type: 'success', text: 'AI knowledge embeddings refreshed.' });
      notify('AI knowledge embeddings refreshed.');
    } else {
      setReindexMsg({ type: 'error', text: res.error || 'Could not reindex embeddings.' });
      notify(res.error || 'Reindex failed.', 'error');
    }
  };

  const handleAddFaq = async (e) => {
    e.preventDefault();
    if (!newFaq.keywords.trim() || !newFaq.answer.trim()) {
      notify('Enter trigger keywords and answer.', 'error');
      return;
    }
    const nextFaqs = [
      {
        id: `faq-${Date.now()}`,
        keywords: newFaq.keywords.trim(),
        question: newFaq.question.trim(),
        answer: newFaq.answer.trim(),
      },
      ...(portfolio.chatbot.customFaqs || []),
    ];
    setBusyKey('faq');
    const res = await saveProfileToDb({
      chatbot: { ...portfolio.chatbot, customFaqs: nextFaqs },
    });
    setBusyKey('');
    if (res.ok) {
      setNewFaq({ keywords: '', question: '', answer: '' });
      notify('Custom Q&A rule saved to database.');
    } else {
      notify(res.error || 'Failed to save Q&A rule.', 'error');
    }
  };

  const handleDeleteFaq = async (faqId) => {
    const nextFaqs = (portfolio.chatbot.customFaqs || []).filter((f) => f.id !== faqId);
    setBusyKey(`del-faq-${faqId}`);
    const res = await saveProfileToDb({
      chatbot: { ...portfolio.chatbot, customFaqs: nextFaqs },
    });
    setBusyKey('');
    if (res.ok) notify('Q&A rule deleted from database.');
    else notify(res.error || 'Failed to delete Q&A rule.', 'error');
  };

  // ─── Unanswered Handlers ──────────────────────────────────────────────────
  const handleResolveUnanswered = async (item, teachAi = false) => {
    const answerText = teachAi ? answerDraft.answer.trim() : '';
    if (teachAi && !answerText) {
      notify('Enter an answer before training AI.', 'error');
      return;
    }
    setBusyKey(`uq-${item.id}`);
    const res = await resolveUnansweredDb(item.id, {
      answer: answerText,
      category: 'faq',
      title: (item.question || '').slice(0, 60),
    });
    if (!res.ok) {
      setBusyKey('');
      notify(res.error || 'Could not resolve question.', 'error');
      return;
    }
    if (teachAi) {
      const kw =
        answerDraft.keywords.trim() ||
        (item.question || '')
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length >= 4)
          .slice(0, 4)
          .join(', ');
      const nextFaqs = [
        { id: `faq-${Date.now()}`, keywords: kw, question: item.question, answer: answerText },
        ...(portfolio.chatbot.customFaqs || []),
      ];
      await saveProfileToDb({
        chatbot: { ...portfolio.chatbot, customFaqs: nextFaqs },
      });
    }
    setBusyKey('');
    setAnsweringId(null);
    setAnswerDraft({ keywords: '', answer: '' });
    notify(teachAi ? 'Answered & added to AI knowledge base!' : 'Marked as resolved.');
  };

  const handleDeleteUnanswered = async (id) => {
    setBusyKey(`del-uq-${id}`);
    const res = await deleteUnansweredDb(id);
    setBusyKey('');
    if (res.ok) notify('Question deleted.');
    else notify(res.error || 'Failed to delete question.', 'error');
  };

  // ─── Inbox Handlers ───────────────────────────────────────────────────────
  const handleToggleMessageRead = async (m) => {
    setBusyKey(`msg-r-${m.id}`);
    const res = await markMessageReadDb(m.id, !m.read);
    setBusyKey('');
    if (!res.ok) notify(res.error || 'Could not update message.', 'error');
  };

  const handleDeleteMessage = async (id) => {
    setBusyKey(`msg-d-${id}`);
    const res = await deleteMessageDb(id);
    setBusyKey('');
    if (res.ok) {
      notify('Message deleted from database.');
      const nextPage =
        messagesPage.content.length <= 1 && messagesPage.page > 0
          ? messagesPage.page - 1
          : messagesPage.page;
      loadMessagesPage(nextPage, 10);
    } else {
      notify(res.error || 'Could not delete message.', 'error');
    }
  };

  // ─── Settings Handlers ────────────────────────────────────────────────────
  const handleAccentPreset = async (preset) => {
    setBusyKey(`accent-${preset.id}`);
    const res = await saveProfileToDb({
      brand: { ...portfolio.brand, accentId: preset.id },
    });
    setBusyKey('');
    if (res.ok) notify(`Theme switched to ${preset.name} & saved to database.`);
    else notify(res.error || 'Failed to save theme.', 'error');
  };

  const handleSaveSocials = async (e) => {
    e.preventDefault();
    setBusyKey('socials');
    const res = await saveProfileToDb({
      socials: { ...portfolio.socials, ...socialsDraft },
      about: {
        ...portfolio.about,
        email: socialsDraft.email || portfolio.about.email,
        phone: socialsDraft.phone || portfolio.about.phone,
      },
    });
    setBusyKey('');
    if (res.ok) notify('Contact links saved to database.');
    else notify(res.error || 'Failed to save contact links.', 'error');
  };

  const filteredProjects = (portfolio.projects || []).filter((p) => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (p.title || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.summary || '').toLowerCase().includes(q)
    );
  });

  const groupedSkills = SKILL_CATEGORIES.map((cat) => ({
    category: cat,
    items: (portfolio.skills || []).filter((s) => s.category === cat),
  })).filter((g) => g.items.length > 0);
  const uncategorizedSkills = (portfolio.skills || []).filter(
    (s) => !SKILL_CATEGORIES.includes(s.category)
  );
  if (uncategorizedSkills.length > 0) {
    groupedSkills.push({ category: 'Other', items: uncategorizedSkills });
  }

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
            className="w-full max-w-[1200px] h-[94dvh] sm:h-[90dvh] max-h-[860px] rounded-2xl border border-white/12 bg-[#08080a] overflow-hidden flex flex-col shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
          >
            {/* Top Bar */}
            <div className="px-5 py-3.5 border-b border-white/10 bg-[#0b0b0d] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[rgba(var(--accent-rgb),0.16)] border border-[rgba(var(--accent-rgb),0.4)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-xl uppercase tracking-wide text-white leading-none truncate">
                    Admin Access Console
                  </h2>
                  <p className="font-mono-tech text-[10px] text-white/45 mt-0.5 truncate">
                    Live database CMS · All edits persist across every device &amp; account
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {toast && (
                  <span
                    className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] ${
                      toast.type === 'error'
                        ? 'bg-red-500/15 border-red-500/40 text-red-300'
                        : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    }`}
                  >
                    {toast.type === 'error' ? (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="max-w-[260px] truncate">{toast.text}</span>
                  </span>
                )}

                {isAdminAuthenticated && (
                  <button
                    onClick={async () => {
                      const res = await refreshPortfolioFromDb();
                      if (res.ok && res.data) {
                        setProfileDraft(buildProfileDraft(res.data));
                        setChatbotDraft(buildChatbotDraft(res.data.chatbot));
                        setSocialsDraft({ ...(res.data.socials || {}) });
                        notify('Refreshed latest data from database.');
                      } else {
                        notify(res.error || 'Could not reach database.', 'error');
                      }
                    }}
                    title={syncError || 'Refresh latest rows from database'}
                    className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                      syncStatus === 'synced'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : syncStatus === 'saving' || syncStatus === 'connecting'
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                        : 'border-red-500/40 bg-red-500/10 text-red-300'
                    }`}
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        syncStatus === 'saving' || syncStatus === 'connecting' ? 'animate-spin' : ''
                      }`}
                    />
                    {syncStatus === 'synced'
                      ? 'Saved in Database'
                      : syncStatus === 'saving'
                      ? 'Saving...'
                      : syncStatus === 'connecting'
                      ? 'Connecting...'
                      : 'DB Error · Retry'}
                  </button>
                )}

                {isAdminAuthenticated && (
                  <button
                    onClick={() => {
                      logoutAdmin();
                      notify('Signed out.');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-white/12 hover:border-red-500/50 hover:text-red-300 text-xs text-white/70 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                )}
                <button
                  onClick={() => setIsAdminOpen(false)}
                  aria-label="Close admin panel"
                  className="w-9 h-9 rounded-lg border border-white/12 hover:bg-white/10 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mobile toast bar */}
            {toast && (
              <div
                className={`md:hidden px-4 py-2 text-[11px] flex items-center gap-2 border-b ${
                  toast.type === 'error'
                    ? 'bg-red-500/15 border-red-500/35 text-red-200'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                }`}
              >
                {toast.type === 'error' ? (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{toast.text}</span>
              </div>
            )}

            {/* Login Gate vs Authenticated Console */}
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
                      Sign in with your administrator account to manage live database content, AI knowledge, and inbox messages.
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
                        {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                    disabled={isLoggingIn}
                    className="btn-accent-glow w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.16em] text-white cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {isLoggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                    {isLoggingIn ? 'Signing in...' : 'Unlock Admin Dashboard'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex-1 flex flex-col md:flex-row min-h-0">
                {/* Sidebar */}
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
                        {tab.id === 'unanswered' && pendingUnansweredCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-[10px] font-bold text-black">
                            {pendingUnansweredCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </aside>

                {/* Tab Body */}
                <div className="flex-1 overflow-y-auto p-3.5 sm:p-7 space-y-6">
                  {/* Global Sync Error Callout */}
                  {syncStatus === 'error' && syncError && (
                    <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/35 text-xs text-red-200 flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                        {syncError}
                      </span>
                      <button
                        onClick={refreshAllAdminData}
                        className="px-3 py-1 rounded-lg border border-red-400/40 text-[11px] hover:bg-red-500/15 cursor-pointer shrink-0"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {/* ── OVERVIEW ── */}
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {[
                          { label: 'Projects', value: portfolio.projects.length, icon: FolderKanban },
                          { label: 'Skills', value: portfolio.skills.length, icon: Sparkles },
                          { label: 'Unread Mail', value: unreadCount, icon: Mail },
                          { label: 'Unanswered AI', value: pendingUnansweredCount, icon: HelpCircle },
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
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${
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
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white">
                              Backend API &amp; PostgreSQL:{' '}
                              <span
                                className={
                                  backendHealth.online ? 'text-emerald-300' : 'text-amber-300'
                                }
                              >
                                {backendHealth.online ? 'Connected' : 'Unreachable'}
                              </span>
                            </p>
                            <p className="font-mono-tech text-[11px] text-white/55 mt-0.5 break-all">
                              {apiBaseUrl} · Database:{' '}
                              {backendHealth.supabaseConnected ? 'Connected' : 'Checking'} · Mail:{' '}
                              <span className={backendHealth.mailConfigured ? 'text-emerald-300' : 'text-amber-300'}>
                                {backendHealth.mailProvider || 'checking'}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            onClick={async () => {
                              setBusyKey('mail-test');
                              setMailTestMsg(null);
                              const res = await apiTestMail(apiBaseUrl);
                              setBusyKey('');
                              if (res.ok && res.data?.sent) {
                                setMailTestMsg({
                                  type: 'success',
                                  text: `Test email sent via ${res.data.provider}! Check your inbox.`,
                                });
                                notify(`Test email delivered via ${res.data.provider}!`);
                              } else {
                                const msg = res.data?.message || res.error || 'Test email failed.';
                                setMailTestMsg({ type: 'error', text: msg });
                                notify(msg, 'error');
                              }
                            }}
                            disabled={busyKey === 'mail-test'}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[rgba(var(--accent-rgb),0.4)] bg-[rgba(var(--accent-rgb),0.1)] hover:bg-[rgba(var(--accent-rgb),0.2)] text-xs text-[var(--accent-bright)] cursor-pointer shrink-0 disabled:opacity-60"
                          >
                            {busyKey === 'mail-test' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Mail className="w-3.5 h-3.5" />
                            )}
                            {busyKey === 'mail-test' ? 'Sending...' : 'Test Email'}
                          </button>
                          <button
                            onClick={refreshAllAdminData}
                            disabled={busyKey === 'refresh-all'}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-black/40 hover:border-[var(--accent)] text-xs text-white/85 cursor-pointer shrink-0 disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${
                                busyKey === 'refresh-all' ? 'animate-spin' : ''
                              }`}
                            />
                            Refresh DB
                          </button>
                        </div>
                      </div>

                      {mailTestMsg && (
                        <div
                          className={`px-4 py-3 rounded-xl text-xs border ${
                            mailTestMsg.type === 'success'
                              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                              : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                          }`}
                        >
                          {mailTestMsg.text}
                        </div>
                      )}

                      {backendHealth.databaseTables && (
                        <div className="glass-panel rounded-2xl p-5 space-y-3">
                          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Database className="w-4 h-4 text-[var(--accent-bright)]" />
                            Database Row Counts
                          </h3>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {Object.entries(backendHealth.databaseTables).map(([k, v]) => (
                              <div
                                key={k}
                                className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5 flex items-center justify-between"
                              >
                                <span className="font-mono-tech text-[10px] text-white/50 capitalize">
                                  {k.replace(/([A-Z])/g, ' $1')}
                                </span>
                                <span className="font-display text-lg text-white">{String(v)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="glass-panel rounded-2xl p-5 space-y-3">
                          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                            <Activity className="w-4 h-4 text-[var(--accent-bright)]" />
                            Database Backup &amp; Restore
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
                              {busyKey === 'import' ? 'Importing...' : 'Import JSON'}
                              <input
                                type="file"
                                accept="application/json"
                                className="hidden"
                                onChange={handleImportJson}
                                disabled={busyKey === 'import'}
                              />
                            </label>
                            <button
                              onClick={handleResetDb}
                              disabled={busyKey === 'reset'}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-xs text-red-300 cursor-pointer disabled:opacity-60"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              {busyKey === 'reset' ? 'Resetting...' : 'Reset DB Seed'}
                            </button>
                          </div>
                        </div>

                        <div className="glass-panel rounded-2xl p-5">
                          <h3 className="text-sm font-semibold text-white mb-2">
                            Latest Inbox Message
                          </h3>
                          {messagesPage.content[0] ? (
                            <div className="text-xs text-white/65 space-y-1">
                              <p className="text-white font-medium">
                                {messagesPage.content[0].name}{' '}
                                <span className="text-white/40 font-normal">
                                  ({messagesPage.content[0].email})
                                </span>
                              </p>
                              <p className="line-clamp-2">{messagesPage.content[0].body}</p>
                            </div>
                          ) : (
                            <p className="text-xs text-white/40">No messages in database yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── HERO & PROFILE ── */}
                  {activeTab === 'profile' && (
                    <form onSubmit={handleSaveProfile} className="space-y-6 max-w-3xl">
                      <div className="glass-panel rounded-2xl p-5 space-y-4">
                        <h3 className="font-display text-xl uppercase text-white">
                          Brand &amp; Portrait
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                          <div>
                            <label className={labelCls}>Monogram</label>
                            <input
                              className={inputCls}
                              maxLength={2}
                              value={profileDraft.brand.initials}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  brand: { ...d.brand, initials: e.target.value.toUpperCase() },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Display Name</label>
                            <input
                              className={inputCls}
                              value={profileDraft.brand.name}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  brand: { ...d.brand, name: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Short Name</label>
                            <input
                              className={inputCls}
                              value={profileDraft.brand.shortName}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  brand: { ...d.brand, shortName: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Full Legal Name</label>
                            <input
                              className={inputCls}
                              value={profileDraft.brand.fullName}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  brand: { ...d.brand, fullName: e.target.value },
                                }))
                              }
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 pt-2">
                          <img
                            src={profileDraft.hero.portraitUrl}
                            alt="Hero preview"
                            className="w-16 h-20 object-cover rounded-xl border border-white/15 bg-black"
                          />
                          <div className="flex-1 min-w-[200px] space-y-2">
                            <label className={labelCls}>Portrait URL or Upload</label>
                            <div className="flex gap-2">
                              <input
                                className={inputCls}
                                value={profileDraft.hero.portraitUrl}
                                onChange={(e) =>
                                  setProfileDraft((d) => ({
                                    ...d,
                                    hero: { ...d.hero, portraitUrl: e.target.value },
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
                            value={profileDraft.hero.eyebrow}
                            onChange={(e) =>
                              setProfileDraft((d) => ({
                                ...d,
                                hero: { ...d.hero, eyebrow: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className={labelCls}>Headline Line 1</label>
                            <input
                              className={inputCls}
                              value={profileDraft.hero.headlineLine1}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  hero: { ...d.hero, headlineLine1: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Headline Line 2</label>
                            <input
                              className={inputCls}
                              value={profileDraft.hero.headlineLine2}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  hero: { ...d.hero, headlineLine2: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Accent Line 3</label>
                            <input
                              className={inputCls}
                              value={profileDraft.hero.headlineLine3}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  hero: { ...d.hero, headlineLine3: e.target.value },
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
                            value={profileDraft.hero.subtitle}
                            onChange={(e) =>
                              setProfileDraft((d) => ({
                                ...d,
                                hero: { ...d.hero, subtitle: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelCls}>Availability Banner</label>
                            <input
                              className={inputCls}
                              value={profileDraft.hero.availability}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  hero: { ...d.hero, availability: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Resume URL</label>
                            <input
                              className={inputCls}
                              value={profileDraft.hero.resumeUrl}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  hero: { ...d.hero, resumeUrl: e.target.value },
                                }))
                              }
                              placeholder="https://.../resume.pdf"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="glass-panel rounded-2xl p-5 space-y-4">
                        <h3 className="font-display text-xl uppercase text-white">
                          About, Stats &amp; Tech Strip
                        </h3>
                        <div>
                          <label className={labelCls}>About Heading</label>
                          <input
                            className={inputCls}
                            value={profileDraft.about.heading}
                            onChange={(e) =>
                              setProfileDraft((d) => ({
                                ...d,
                                about: { ...d.about, heading: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>About Bio</label>
                          <textarea
                            rows={3}
                            className={inputCls}
                            value={profileDraft.about.bio}
                            onChange={(e) =>
                              setProfileDraft((d) => ({
                                ...d,
                                about: { ...d.about, bio: e.target.value },
                              }))
                            }
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelCls}>Location &amp; Languages</label>
                            <input
                              className={inputCls}
                              value={profileDraft.about.location}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  about: { ...d.about, location: e.target.value },
                                }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Preferred Work Locations</label>
                            <input
                              className={inputCls}
                              value={profileDraft.about.preferredLocations}
                              onChange={(e) =>
                                setProfileDraft((d) => ({
                                  ...d,
                                  about: { ...d.about, preferredLocations: e.target.value },
                                }))
                              }
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                          {profileDraft.stats.map((st, idx) => (
                            <div key={st.id || idx} className="space-y-1.5">
                              <input
                                className={inputCls}
                                value={st.value}
                                onChange={(e) =>
                                  setProfileDraft((d) => ({
                                    ...d,
                                    stats: d.stats.map((item, i) =>
                                      i === idx ? { ...item, value: e.target.value } : item
                                    ),
                                  }))
                                }
                              />
                              <input
                                className={`${inputCls} text-[10px]`}
                                value={st.label}
                                onChange={(e) =>
                                  setProfileDraft((d) => ({
                                    ...d,
                                    stats: d.stats.map((item, i) =>
                                      i === idx ? { ...item, label: e.target.value } : item
                                    ),
                                  }))
                                }
                              />
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelCls}>Hero Tech Strip (comma-separated)</label>
                            <input
                              className={inputCls}
                              value={profileDraft.techStripText}
                              onChange={(e) =>
                                setProfileDraft((d) => ({ ...d, techStripText: e.target.value }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Target Roles (comma-separated)</label>
                            <input
                              className={inputCls}
                              value={profileDraft.targetRolesText}
                              onChange={(e) =>
                                setProfileDraft((d) => ({ ...d, targetRolesText: e.target.value }))
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div className="sticky bottom-0 py-3 bg-[#08080a]/95 backdrop-blur border-t border-white/10 flex items-center justify-between gap-3">
                        <span className="font-mono-tech text-[10px] text-white/45">
                          Changes apply live across all visitors after saving.
                        </span>
                        <button
                          type="submit"
                          disabled={busyKey === 'profile'}
                          className="btn-accent-glow px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                        >
                          {busyKey === 'profile' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4" />
                          )}
                          {busyKey === 'profile' ? 'Saving...' : 'Save Profile to Database'}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ── PROJECTS ── */}
                  {activeTab === 'projects' && (
                    <div className="space-y-8">
                      <form
                        onSubmit={handleSaveProject}
                        className="glass-panel-accent rounded-2xl p-5 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-xl uppercase text-white flex items-center gap-2">
                            <Plus className="w-5 h-5 text-[var(--accent-bright)]" />
                            {editingProjectId ? 'Edit Featured Project' : 'Add Featured Project'}
                          </h3>
                          {editingProjectId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProjectId(null);
                                setProjectForm(EMPTY_PROJECT);
                              }}
                              className="font-mono-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <input
                            className={`${inputCls} sm:col-span-2`}
                            placeholder="Project Title"
                            value={projectForm.title}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, title: e.target.value })
                            }
                          />
                          <select
                            className={inputCls}
                            value={projectForm.category}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, category: e.target.value })
                            }
                          >
                            {PROJECT_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            className={inputCls}
                            placeholder="Year"
                            value={projectForm.year}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, year: e.target.value })
                            }
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input
                            className={inputCls}
                            placeholder="Status (e.g. Completed · Featured)"
                            value={projectForm.status}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, status: e.target.value })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="GitHub Repo URL"
                            value={projectForm.repoUrl}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, repoUrl: e.target.value })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="Live Demo URL (optional)"
                            value={projectForm.liveUrl}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, liveUrl: e.target.value })
                            }
                          />
                        </div>
                        <textarea
                          rows={2}
                          className={inputCls}
                          placeholder="Short project summary (shown on card)..."
                          value={projectForm.summary}
                          onChange={(e) =>
                            setProjectForm({ ...projectForm, summary: e.target.value })
                          }
                        />
                        <textarea
                          rows={2}
                          className={inputCls}
                          placeholder="Detailed description (shown in modal & AI, optional)..."
                          value={projectForm.description}
                          onChange={(e) =>
                            setProjectForm({ ...projectForm, description: e.target.value })
                          }
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            className={inputCls}
                            placeholder="Tech stack (comma-separated)"
                            value={projectForm.techText}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, techText: e.target.value })
                            }
                          />
                          <input
                            className={inputCls}
                            placeholder="Impact metric (optional)"
                            value={projectForm.metrics}
                            onChange={(e) =>
                              setProjectForm({ ...projectForm, metrics: e.target.value })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between flex-wrap gap-3">
                          <label className="inline-flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={projectForm.featured}
                              onChange={(e) =>
                                setProjectForm({ ...projectForm, featured: e.target.checked })
                              }
                              className="accent-[var(--accent)]"
                            />
                            Mark as featured
                          </label>
                          <button
                            type="submit"
                            disabled={busyKey === 'project'}
                            className="btn-accent-glow px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                          >
                            {busyKey === 'project' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            {editingProjectId ? 'Update Project in DB' : 'Publish Project to DB'}
                          </button>
                        </div>
                      </form>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-3">
                          <h4 className="font-display text-lg uppercase text-white">
                            Featured Projects ({filteredProjects.length})
                          </h4>
                          <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              className={`${inputCls} pl-8 py-2`}
                              placeholder="Filter projects..."
                              value={projectSearch}
                              onChange={(e) => setProjectSearch(e.target.value)}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {filteredProjects.map((p) => (
                            <div
                              key={p.id}
                              className="glass-panel rounded-2xl p-4 flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <span className="font-mono-tech text-[10px] uppercase text-[var(--accent-bright)]">
                                  {p.category} · {p.year}
                                </span>
                                <h4 className="font-display text-xl uppercase text-white mt-0.5 truncate">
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
                                  onClick={() => handleDeleteProject(p.id)}
                                  disabled={busyKey === `del-p-${p.id}`}
                                  title="Delete project"
                                  className="p-2 rounded-lg border border-white/10 hover:border-red-500/40 text-white/50 hover:text-red-400 cursor-pointer disabled:opacity-40"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Additional Projects CRUD */}
                      <div className="border-t border-white/10 pt-6 space-y-4">
                        <form
                          onSubmit={handleSaveAdditional}
                          className="glass-panel rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xl uppercase text-white">
                              {editingAdditionalId
                                ? 'Edit Additional Project'
                                : 'Add Additional Project'}
                            </h3>
                            {editingAdditionalId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAdditionalId(null);
                                  setAdditionalForm(EMPTY_ADDITIONAL);
                                }}
                                className="font-mono-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
                              >
                                Cancel Edit
                              </button>
                            )}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              className={inputCls}
                              placeholder="Title"
                              value={additionalForm.title}
                              onChange={(e) =>
                                setAdditionalForm({ ...additionalForm, title: e.target.value })
                              }
                            />
                            <input
                              className={inputCls}
                              placeholder="Tech (e.g. Spring Boot · React)"
                              value={additionalForm.tech}
                              onChange={(e) =>
                                setAdditionalForm({ ...additionalForm, tech: e.target.value })
                              }
                            />
                            <input
                              className={inputCls}
                              placeholder="GitHub / Repo URL (optional)"
                              value={additionalForm.repoUrl}
                              onChange={(e) =>
                                setAdditionalForm({ ...additionalForm, repoUrl: e.target.value })
                              }
                            />
                          </div>
                          <input
                            className={inputCls}
                            placeholder="One-line description"
                            value={additionalForm.description}
                            onChange={(e) =>
                              setAdditionalForm({ ...additionalForm, description: e.target.value })
                            }
                          />
                          <button
                            type="submit"
                            disabled={busyKey === 'additional'}
                            className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer disabled:opacity-60"
                          >
                            {editingAdditionalId ? 'Update Item' : 'Add Item'}
                          </button>
                        </form>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {(portfolio.additionalProjects || []).map((ap) => (
                            <div
                              key={ap.id}
                              className="glass-panel rounded-xl p-3.5 flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{ap.title}</p>
                                <p className="font-mono-tech text-[10px] text-[var(--accent-bright)] truncate">
                                  {ap.tech}
                                </p>
                                <p className="text-[11px] text-white/55 mt-1 line-clamp-2">
                                  {ap.description}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditingAdditionalId(ap.id);
                                    setAdditionalForm({
                                      title: ap.title || '',
                                      description: ap.description || '',
                                      tech: ap.tech || '',
                                      repoUrl: ap.repoUrl || '',
                                    });
                                  }}
                                  className="p-1.5 text-white/45 hover:text-[var(--accent-bright)] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteAdditional(ap.id)}
                                  className="p-1.5 text-white/45 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── SKILLS & EXPERIENCE ── */}
                  {activeTab === 'skills' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Skills Column */}
                      <div className="space-y-4">
                        <form
                          onSubmit={handleSaveSkill}
                          className="glass-panel-accent rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xl uppercase text-white">
                              {editingSkillId ? 'Edit Skill' : 'Add Skill'}
                            </h3>
                            {editingSkillId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSkillId(null);
                                  setSkillForm(EMPTY_SKILL);
                                }}
                                className="font-mono-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
                              >
                                Cancel Edit
                              </button>
                            )}
                          </div>
                          <input
                            className={inputCls}
                            placeholder="Skill Name (e.g. Kubernetes)"
                            value={skillForm.name}
                            onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <select
                              className={inputCls}
                              value={skillForm.category}
                              onChange={(e) =>
                                setSkillForm({ ...skillForm, category: e.target.value })
                              }
                            >
                              {SKILL_CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min={10}
                                max={100}
                                className="flex-1 accent-[var(--accent)]"
                                value={skillForm.level}
                                onChange={(e) =>
                                  setSkillForm({ ...skillForm, level: Number(e.target.value) })
                                }
                              />
                              <input
                                type="number"
                                min={10}
                                max={100}
                                className={`${inputCls} w-16 text-center px-2`}
                                value={skillForm.level}
                                onChange={(e) =>
                                  setSkillForm({ ...skillForm, level: e.target.value })
                                }
                              />
                            </div>
                          </div>
                          <button
                            type="submit"
                            disabled={busyKey === 'skill'}
                            className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
                          >
                            {busyKey === 'skill' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            {editingSkillId ? 'Update Skill in DB' : 'Add Skill to DB'}
                          </button>
                        </form>

                        <div className="space-y-4">
                          {groupedSkills.map((group) => (
                            <div key={group.category} className="space-y-1.5">
                              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-white/40 px-1">
                                {group.category} ({group.items.length})
                              </p>
                              {group.items.map((s) => (
                                <div
                                  key={s.id}
                                  className="glass-panel rounded-xl px-4 py-2.5 flex items-center justify-between gap-2"
                                >
                                  <div className="text-xs min-w-0">
                                    <span className="text-white font-medium">{s.name}</span>
                                    <span className="ml-2 font-mono-tech text-[10px] text-[var(--accent-bright)]">
                                      {s.level}%
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      onClick={() => {
                                        setEditingSkillId(s.id);
                                        setSkillForm({
                                          name: s.name || '',
                                          category: s.category || 'Backend & Microservices',
                                          level: s.level ?? 80,
                                        });
                                      }}
                                      title="Edit skill"
                                      className="p-1.5 text-white/45 hover:text-[var(--accent-bright)] cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteSkill(s.id)}
                                      disabled={busyKey === `del-sk-${s.id}`}
                                      title="Delete skill"
                                      className="p-1.5 text-white/45 hover:text-red-400 cursor-pointer disabled:opacity-40"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Experience Column */}
                      <div className="space-y-4">
                        <form
                          onSubmit={handleSaveExp}
                          className="glass-panel-accent rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xl uppercase text-white">
                              {editingExpId ? 'Edit Experience / Education' : 'Add Experience / Education'}
                            </h3>
                            {editingExpId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingExpId(null);
                                  setExpForm(EMPTY_EXP);
                                }}
                                className="font-mono-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
                              >
                                Cancel Edit
                              </button>
                            )}
                          </div>
                          <input
                            className={inputCls}
                            placeholder="Role / Degree Title"
                            value={expForm.role}
                            onChange={(e) => setExpForm({ ...expForm, role: e.target.value })}
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <input
                              className={inputCls}
                              placeholder="Company / School"
                              value={expForm.company}
                              onChange={(e) => setExpForm({ ...expForm, company: e.target.value })}
                            />
                            <input
                              className={inputCls}
                              placeholder="Period"
                              value={expForm.period}
                              onChange={(e) => setExpForm({ ...expForm, period: e.target.value })}
                            />
                            <input
                              className={inputCls}
                              placeholder="Location"
                              value={expForm.location}
                              onChange={(e) => setExpForm({ ...expForm, location: e.target.value })}
                            />
                          </div>
                          <textarea
                            rows={2}
                            className={inputCls}
                            placeholder="Summary..."
                            value={expForm.summary}
                            onChange={(e) => setExpForm({ ...expForm, summary: e.target.value })}
                          />
                          <textarea
                            rows={2}
                            className={inputCls}
                            placeholder="Bullet highlights (one per line, optional)"
                            value={expForm.bulletsText}
                            onChange={(e) =>
                              setExpForm({ ...expForm, bulletsText: e.target.value })
                            }
                          />
                          <button
                            type="submit"
                            disabled={busyKey === 'exp'}
                            className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
                          >
                            {busyKey === 'exp' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            {editingExpId ? 'Update Entry in DB' : 'Add Entry to DB'}
                          </button>
                        </form>

                        <div className="space-y-2.5">
                          {(portfolio.experience || []).map((ex) => (
                            <div
                              key={ex.id}
                              className="glass-panel rounded-xl px-4 py-3 flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white">{ex.role}</p>
                                <p className="text-[11px] text-[var(--accent-bright)]">
                                  {ex.company} · {ex.period}
                                </p>
                                {ex.summary && (
                                  <p className="text-[11px] text-white/55 mt-1 line-clamp-2">
                                    {ex.summary}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => handleStartEditExp(ex)}
                                  className="p-1.5 text-white/45 hover:text-[var(--accent-bright)] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteExp(ex.id)}
                                  disabled={busyKey === `del-ex-${ex.id}`}
                                  className="p-1.5 text-white/45 hover:text-red-400 cursor-pointer disabled:opacity-40"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── AWARDS & CERTS ── */}
                  {activeTab === 'awards' && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Achievements */}
                      <div className="space-y-4">
                        <form
                          onSubmit={handleSaveAchievement}
                          className="glass-panel-accent rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xl uppercase text-white">
                              {editingAchId ? 'Edit Achievement' : 'Add Achievement'}
                            </h3>
                            {editingAchId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAchId(null);
                                  setAchForm(EMPTY_ACHIEVEMENT);
                                }}
                                className="font-mono-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
                              >
                                Cancel Edit
                              </button>
                            )}
                          </div>
                          <input
                            className={inputCls}
                            placeholder="Achievement Title"
                            value={achForm.title}
                            onChange={(e) => setAchForm({ ...achForm, title: e.target.value })}
                          />
                          <input
                            className={inputCls}
                            placeholder="Meta / Year / Rank (e.g. 2026 · Global Rank ...)"
                            value={achForm.meta}
                            onChange={(e) => setAchForm({ ...achForm, meta: e.target.value })}
                          />
                          <textarea
                            rows={2}
                            className={inputCls}
                            placeholder="Short description..."
                            value={achForm.description}
                            onChange={(e) =>
                              setAchForm({ ...achForm, description: e.target.value })
                            }
                          />
                          <button
                            type="submit"
                            disabled={busyKey === 'ach'}
                            className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer disabled:opacity-60"
                          >
                            {editingAchId ? 'Update Achievement' : 'Save Achievement'}
                          </button>
                        </form>

                        <div className="space-y-2.5">
                          {(portfolio.achievements || []).map((ac) => (
                            <div
                              key={ac.id}
                              className="glass-panel rounded-xl px-4 py-3 flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white">{ac.title}</p>
                                <p className="font-mono-tech text-[10px] text-[var(--accent-bright)]">
                                  {ac.meta}
                                </p>
                                {ac.description && (
                                  <p className="text-[11px] text-white/55 mt-1">{ac.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditingAchId(ac.id);
                                    setAchForm({
                                      title: ac.title || '',
                                      meta: ac.meta || '',
                                      description: ac.description || '',
                                    });
                                  }}
                                  className="p-1.5 text-white/45 hover:text-[var(--accent-bright)] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteAchievement(ac.id)}
                                  className="p-1.5 text-white/45 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Certifications */}
                      <div className="space-y-4">
                        <form
                          onSubmit={handleSaveCert}
                          className="glass-panel-accent rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xl uppercase text-white">
                              {editingCertId ? 'Edit Certification' : 'Add Certification'}
                            </h3>
                            {editingCertId && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCertId(null);
                                  setCertForm(EMPTY_CERT);
                                }}
                                className="font-mono-tech text-[10px] text-white/60 hover:text-white cursor-pointer"
                              >
                                Cancel Edit
                              </button>
                            )}
                          </div>
                          <input
                            className={inputCls}
                            placeholder="Certificate Title"
                            value={certForm.title}
                            onChange={(e) => setCertForm({ ...certForm, title: e.target.value })}
                          />
                          <input
                            className={inputCls}
                            placeholder="Issuer (e.g. HackerRank, NPTEL)"
                            value={certForm.issuer}
                            onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })}
                          />
                          <input
                            className={inputCls}
                            placeholder="Verification URL (optional)"
                            value={certForm.credentialUrl}
                            onChange={(e) =>
                              setCertForm({ ...certForm, credentialUrl: e.target.value })
                            }
                          />
                          <button
                            type="submit"
                            disabled={busyKey === 'cert'}
                            className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer disabled:opacity-60"
                          >
                            {editingCertId ? 'Update Certification' : 'Save Certification'}
                          </button>
                        </form>

                        <div className="space-y-2.5">
                          {(portfolio.certifications || []).map((c) => (
                            <div
                              key={c.id}
                              className="glass-panel rounded-xl px-4 py-3 flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white">{c.title}</p>
                                <p className="font-mono-tech text-[10px] text-[var(--accent-bright)]">
                                  {c.issuer}
                                </p>
                                {c.credentialUrl && (
                                  <a
                                    href={c.credentialUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[10px] text-white/50 hover:text-white underline truncate block mt-0.5"
                                  >
                                    {c.credentialUrl}
                                  </a>
                                )}
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditingCertId(c.id);
                                    setCertForm({
                                      title: c.title || '',
                                      issuer: c.issuer || '',
                                      credentialUrl: c.credentialUrl || '',
                                    });
                                  }}
                                  className="p-1.5 text-white/45 hover:text-[var(--accent-bright)] cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteCert(c.id)}
                                  className="p-1.5 text-white/45 hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── AI CHATBOT CONTROL ── */}
                  {activeTab === 'chatbot' && (
                    <div className="space-y-6">
                      <form
                        onSubmit={handleSaveChatbotConfig}
                        className="glass-panel rounded-2xl p-5 space-y-4"
                      >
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
                            {backendHealth.online ? 'Backend Online' : 'Backend Offline'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className={labelCls}>Bot Display Name</label>
                            <input
                              className={inputCls}
                              value={chatbotDraft.botName}
                              onChange={(e) =>
                                setChatbotDraft((d) => ({ ...d, botName: e.target.value }))
                              }
                            />
                          </div>
                          <div>
                            <label className={labelCls}>API Endpoint (env-managed)</label>
                            <input
                              className={`${inputCls} opacity-60 cursor-not-allowed`}
                              value={apiBaseUrl}
                              readOnly
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelCls}>Bot Tagline</label>
                          <input
                            className={inputCls}
                            value={chatbotDraft.tagline}
                            onChange={(e) =>
                              setChatbotDraft((d) => ({ ...d, tagline: e.target.value }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Welcome Message</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={chatbotDraft.welcomeMessage}
                            onChange={(e) =>
                              setChatbotDraft((d) => ({ ...d, welcomeMessage: e.target.value }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>System Instructions</label>
                          <textarea
                            rows={2}
                            className={inputCls}
                            value={chatbotDraft.systemPrompt}
                            onChange={(e) =>
                              setChatbotDraft((d) => ({ ...d, systemPrompt: e.target.value }))
                            }
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Quick Prompts (one per line)</label>
                          <textarea
                            rows={3}
                            className={inputCls}
                            value={chatbotDraft.quickPromptsText}
                            onChange={(e) =>
                              setChatbotDraft((d) => ({ ...d, quickPromptsText: e.target.value }))
                            }
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={handleReindexRag}
                              disabled={busyKey === 'reindex'}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-[var(--accent)] text-xs text-white/85 cursor-pointer disabled:opacity-60"
                            >
                              <RefreshCw
                                className={`w-3.5 h-3.5 ${
                                  busyKey === 'reindex' ? 'animate-spin' : ''
                                }`}
                              />
                              {busyKey === 'reindex' ? 'Reindexing...' : 'Reindex AI Knowledge'}
                            </button>
                            {reindexMsg && (
                              <span
                                className={`text-[11px] ${
                                  reindexMsg.type === 'error'
                                    ? 'text-red-300'
                                    : 'text-emerald-300'
                                }`}
                              >
                                {reindexMsg.text}
                              </span>
                            )}
                          </div>
                          <button
                            type="submit"
                            disabled={busyKey === 'chatbot'}
                            className="btn-accent-glow px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                          >
                            {busyKey === 'chatbot' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            Save Chatbot Config to Database
                          </button>
                        </div>
                      </form>

                      {/* Custom Q&A Rules */}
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
                            placeholder="Keywords (comma-separated, e.g. aws, cloud)"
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
                          disabled={busyKey === 'faq'}
                          className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer disabled:opacity-60"
                        >
                          {busyKey === 'faq' ? 'Saving...' : 'Save Rule to DB'}
                        </button>

                        <div className="pt-3 space-y-2">
                          {(portfolio.chatbot.customFaqs || []).map((faq) => (
                            <div
                              key={faq.id}
                              className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-start justify-between gap-3"
                            >
                              <div className="text-xs min-w-0">
                                <p className="font-mono-tech text-[10px] text-[var(--accent-bright)]">
                                  Keywords: {faq.keywords}
                                </p>
                                <p className="text-white/80 mt-1">{faq.answer}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteFaq(faq.id)}
                                disabled={busyKey === `del-faq-${faq.id}`}
                                className="text-white/40 hover:text-red-400 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </form>

                      {/* Conversation Logs */}
                      <div className="glass-panel rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-xl uppercase text-white">
                            Recent Chat Logs
                          </h3>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={refreshHealthAndLogs}
                              className="text-[11px] font-mono-tech text-white/60 hover:text-white cursor-pointer"
                            >
                              Refresh
                            </button>
                            <button
                              onClick={async () => {
                                const res = await apiClearChatHistory(apiBaseUrl);
                                clearLocalChatLogs();
                                if (res.ok) {
                                  setBackendLogs([]);
                                  notify('Chat logs cleared.');
                                } else {
                                  notify(res.error || 'Could not clear backend logs.', 'error');
                                }
                              }}
                              className="text-[11px] font-mono-tech text-red-300/80 hover:text-red-300 cursor-pointer"
                            >
                              Clear Logs
                            </button>
                          </div>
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
                                  <span>{log.source || 'assistant'}</span>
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
                            Unanswered Questions ({unansweredQuestions.length})
                          </h3>
                          <p className="font-mono-tech text-[10px] text-white/50 mt-0.5">
                            Questions stored in PostgreSQL when the assistant lacked context. Answer them below to train the AI immediately.
                          </p>
                        </div>
                        <button
                          onClick={refreshUnansweredDb}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/75 hover:text-white cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Refresh
                        </button>
                      </div>

                      {unansweredQuestions.length === 0 ? (
                        <div className="glass-panel rounded-2xl p-10 text-center text-xs text-white/45">
                          No unanswered questions stored in the database yet.
                        </div>
                      ) : (
                        unansweredQuestions.map((item) => {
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
                                      {item.timestamp
                                        ? new Date(item.timestamp).toLocaleString()
                                        : ''}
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
                                      disabled={busyKey === `uq-${item.id}`}
                                      className="px-2.5 py-1.5 rounded-lg border border-white/15 text-[11px] text-white/75 hover:text-white cursor-pointer"
                                    >
                                      Mark Done
                                    </button>
                                  )}
                                  <button
                                    onClick={() => handleDeleteUnanswered(item.id)}
                                    disabled={busyKey === `del-uq-${item.id}`}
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
                                    disabled={busyKey === `uq-${item.id}`}
                                    className="btn-accent-glow px-4 py-2 rounded-xl text-xs font-bold uppercase text-white cursor-pointer disabled:opacity-60"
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

                  {/* ── INBOX (PAGINATED DB) ── */}
                  {activeTab === 'inbox' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <h3 className="font-display text-2xl uppercase text-white">
                          Contact Messages ({messagesPage.totalElements || 0})
                        </h3>
                        <button
                          onClick={() => loadMessagesPage(messagesPage.page || 0, 10)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/75 hover:text-white cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Refresh
                        </button>
                      </div>

                      {messagesPage.content.length === 0 ? (
                        <div className="glass-panel rounded-2xl p-10 text-center text-xs text-white/45">
                          Inbox is empty. Contact form submissions are stored directly in PostgreSQL.
                        </div>
                      ) : (
                        <>
                          {messagesPage.content.map((m) => (
                            <div
                              key={m.id}
                              className={`rounded-2xl p-5 border transition-colors ${
                                m.read
                                  ? 'glass-panel border-white/10'
                                  : 'glass-panel-accent border-[rgba(var(--accent-rgb),0.45)]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    {!m.read && (
                                      <span className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0" />
                                    )}
                                    <h4 className="text-sm font-semibold text-white truncate">
                                      {m.subject}
                                    </h4>
                                  </div>
                                  <p className="font-mono-tech text-[11px] text-[var(--accent-bright)] mt-0.5 truncate">
                                    {m.name} · {m.email}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    onClick={() => handleToggleMessageRead(m)}
                                    disabled={busyKey === `msg-r-${m.id}`}
                                    className="px-2.5 py-1 rounded-lg border border-white/15 text-[11px] text-white/75 hover:text-white cursor-pointer"
                                  >
                                    {m.read ? 'Mark Unread' : 'Mark Read'}
                                  </button>
                                  <button
                                    onClick={() => handleDeleteMessage(m.id)}
                                    disabled={busyKey === `msg-d-${m.id}`}
                                    className="p-1.5 rounded-lg border border-white/10 text-white/45 hover:text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <p className="mt-3 text-xs leading-relaxed text-white/75 whitespace-pre-wrap">
                                {m.body}
                              </p>
                              <p className="mt-2 font-mono-tech text-[10px] text-white/35">
                                {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                              </p>
                            </div>
                          ))}

                          {messagesPage.totalPages > 1 && (
                            <div className="flex items-center justify-between pt-2">
                              <button
                                disabled={messagesPage.page <= 0}
                                onClick={() => loadMessagesPage(messagesPage.page - 1, 10)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/80 disabled:opacity-40 cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                Prev
                              </button>
                              <span className="font-mono-tech text-[11px] text-white/50">
                                Page {messagesPage.page + 1} of {messagesPage.totalPages}
                              </span>
                              <button
                                disabled={messagesPage.last}
                                onClick={() => loadMessagesPage(messagesPage.page + 1, 10)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs text-white/80 disabled:opacity-40 cursor-pointer"
                              >
                                Next
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </>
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
                                onClick={() => handleAccentPreset(preset)}
                                disabled={busyKey === `accent-${preset.id}`}
                                className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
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

                      <form
                        onSubmit={handleSaveSocials}
                        className="glass-panel rounded-2xl p-5 space-y-3"
                      >
                        <h3 className="font-display text-xl uppercase text-white">
                          Social &amp; Contact Links
                        </h3>
                        {['email', 'phone', 'github', 'linkedin', 'twitter'].map((key) => (
                          <div key={key}>
                            <label className={labelCls}>{key}</label>
                            <input
                              className={inputCls}
                              value={socialsDraft[key] || ''}
                              onChange={(e) =>
                                setSocialsDraft((s) => ({ ...s, [key]: e.target.value }))
                              }
                            />
                          </div>
                        ))}
                        <div className="pt-1">
                          <button
                            type="submit"
                            disabled={busyKey === 'socials'}
                            className="btn-accent-glow px-5 py-2.5 rounded-xl text-xs font-bold uppercase text-white cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                          >
                            {busyKey === 'socials' ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            Save Contact Links to DB
                          </button>
                        </div>
                      </form>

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
                            Active user:{' '}
                            <span className="text-[var(--accent-bright)]">
                              {adminUsername || 'admin'}
                            </span>
                          </span>
                        </div>
                        <p className="font-mono-tech text-[10px] text-emerald-300/80">
                          Stored in PostgreSQL with BCrypt password hashing and verified via signed Bearer tokens.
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

                        <button
                          type="submit"
                          disabled={busyKey === 'creds'}
                          className="btn-accent-glow px-5 py-2.5 rounded-xl text-xs font-bold uppercase text-white cursor-pointer inline-flex items-center gap-2 disabled:opacity-60"
                        >
                          {busyKey === 'creds' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          {busyKey === 'creds' ? 'Updating...' : 'Update Login'}
                        </button>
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
