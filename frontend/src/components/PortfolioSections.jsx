import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Award,
  Bot,
  Briefcase,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  FlaskConical,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trophy,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { BrandMonogram } from './BrandIcons';
import { apiGetProjectsPage } from '../services/apiClient';
import { sendEmailEscalation } from '../services/chatService';

const PAGE_SIZE = 6;

function SectionEyebrow({ number, label }) {
  return (
    <div className="inline-flex items-center gap-3 text-[11px] font-mono-tech uppercase tracking-[0.22em] text-[var(--accent-bright)] mb-3">
      <span className="text-white/40">{number}</span>
      <span className="w-6 h-[1px] bg-[var(--accent)]" />
      <span>{label}</span>
    </div>
  );
}

export default function PortfolioSections() {
  const { apiBaseUrl, portfolio, submitContactDb, setIsChatOpen, setIsAdminOpen } = usePortfolio();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [projectPage, setProjectPage] = useState(0);
  const [pageData, setPageData] = useState({
    content: null,
    totalElements: 0,
    totalPages: 1,
    categories: [],
    loading: false,
  });

  const [selectedProject, setSelectedProject] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const [formState, setFormState] = useState({
    name: '',
    email: '',
    subject: '',
    body: '',
  });
  const [formStatus, setFormStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Debounce search query (300ms) for snappy server-side querying
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setProjectPage(0);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Fetch paginated, filtered, searched projects directly from Spring Boot / Supabase DB
  useEffect(() => {
    let active = true;
    setPageData((prev) => ({ ...prev, loading: true }));
    apiGetProjectsPage(apiBaseUrl, {
      category: selectedCategory,
      search: debouncedSearch,
      page: projectPage,
      size: PAGE_SIZE,
    }).then((res) => {
      if (!active) return;
      if (res.ok && res.data && Array.isArray(res.data.content)) {
        setPageData({
          content: res.data.content,
          totalElements: res.data.totalElements ?? res.data.content.length,
          totalPages: Math.max(1, res.data.totalPages ?? 1),
          categories: res.data.categories || [],
          loading: false,
        });
      } else {
        // Graceful fallback to hydrated portfolio list if network is waking up
        setPageData((prev) => ({ ...prev, content: null, loading: false }));
      }
    });
    return () => {
      active = false;
    };
  }, [apiBaseUrl, selectedCategory, debouncedSearch, projectPage, portfolio.projects.length]);

  const localCategories = [...new Set(portfolio.projects.map((p) => p.category))];
  const categories = [
    'All',
    ...(pageData.categories.length > 0 ? pageData.categories : localCategories),
  ];

  // Auto-reset filter if deleted project left current category empty
  useEffect(() => {
    if (selectedCategory !== 'All' && !categories.includes(selectedCategory)) {
      setSelectedCategory('All');
      setProjectPage(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [portfolio.projects.length]);

  const displayedProjects = (() => {
    if (Array.isArray(pageData.content)) return pageData.content;
    const s = debouncedSearch.toLowerCase();
    return portfolio.projects
      .filter((p) => selectedCategory === 'All' || p.category === selectedCategory)
      .filter(
        (p) =>
          !s ||
          p.title.toLowerCase().includes(s) ||
          (p.summary || '').toLowerCase().includes(s) ||
          (p.tech || []).join(' ').toLowerCase().includes(s)
      )
      .slice(projectPage * PAGE_SIZE, (projectPage + 1) * PAGE_SIZE);
  })();

  const totalProjectsShown = Array.isArray(pageData.content)
    ? pageData.totalElements
    : portfolio.projects.length;
  const totalPages = Array.isArray(pageData.content)
    ? pageData.totalPages
    : Math.max(1, Math.ceil(portfolio.projects.length / PAGE_SIZE));

  const skillCategories = [...new Set(portfolio.skills.map((s) => s.category))];
  const msafProject = portfolio.projects.find(
    (p) => p.id === 'p4' || (p.title || '').toLowerCase().includes('msaf-net')
  );

  const handleCopy = (key, value) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.email.trim() || !formState.body.trim()) {
      setFormStatus({ type: 'error', text: 'Please fill in your name, email, and message.' });
      return;
    }
    setSubmitting(true);
    const [dbRes, emailRes] = await Promise.all([
      submitContactDb({
        name: formState.name.trim(),
        email: formState.email.trim(),
        subject: formState.subject.trim() || 'Portfolio Inquiry',
        body: formState.body.trim(),
      }),
      sendEmailEscalation({
        apiBaseUrl,
        name: formState.name.trim(),
        email: formState.email.trim(),
        subject: formState.subject.trim() || 'Portfolio Inquiry',
        message: formState.body.trim(),
        sessionId: 'contact-form',
      }),
    ]);
    setSubmitting(false);

    if (dbRes?.ok || emailRes?.sent) {
      setFormState({ name: '', email: '', subject: '', body: '' });
      setFormStatus({
        type: 'success',
        text: emailRes?.sent
          ? emailRes?.autoReplySent
            ? 'Message saved & emailed! Check your inbox for a confirmation.'
            : 'Message saved to database & emailed directly!'
          : 'Message saved to the database Inbox! (Direct email alert is currently unavailable.)',
      });
    } else {
      setFormStatus({
        type: 'error',
        text: dbRes?.error || 'Could not send message right now. Please email directly.',
      });
    }
    setTimeout(() => setFormStatus(null), 6500);
  };

  return (
    <div className="bg-[#050505] relative">
      {/* ─── ABOUT SECTION ─────────────────────────────────────────────── */}
      <section id="about" className="py-16 sm:py-20 lg:py-24 border-t border-white/[0.06] relative">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-5"
            >
              <SectionEyebrow number="01" label="ABOUT ME" />
              <h2 className="font-display text-[2rem] sm:text-5xl uppercase leading-[0.98] text-white break-words">
                {portfolio.about.heading}
              </h2>
              <p className="mt-5 font-mono-tech text-[13px] leading-relaxed text-white/65">
                {portfolio.about.bio}
              </p>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/10 bg-white/[0.03] text-xs text-white/75">
                  <MapPin className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
                  {portfolio.about.location}
                </span>
                <button
                  onClick={() => setIsChatOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[rgba(var(--accent-rgb),0.4)] bg-[rgba(var(--accent-rgb),0.1)] text-xs font-semibold text-[var(--accent-bright)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer"
                >
                  <Bot className="w-3.5 h-3.5" />
                  Chat with MyAI
                </button>
              </div>

              {portfolio.targetRoles?.length > 0 && (
                <div className="mt-6">
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/45 mb-2.5">
                    Target Roles · {portfolio.about.preferredLocations}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {portfolio.targetRoles.map((role) => (
                      <span
                        key={role}
                        className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 font-mono-tech text-[10px] text-white/75"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-7 grid grid-cols-1 md:grid-cols-3 gap-4"
            >
              {(portfolio.about.highlights || []).map((item, idx) => (
                <div
                  key={item.id}
                  className="glass-panel rounded-2xl p-6 hover:border-[rgba(var(--accent-rgb),0.4)] transition-all group"
                >
                  <div className="w-9 h-9 rounded-lg bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.3)] flex items-center justify-center font-mono-tech text-xs font-bold text-[var(--accent-bright)] mb-4">
                    0{idx + 1}
                  </div>
                  <h3 className="text-base font-semibold text-white group-hover:text-[var(--accent-bright)] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-white/55">
                    {item.description}
                  </p>
                </div>
              ))}

              {/* Architecture Callout Terminal Card */}
              <div className="md:col-span-3 glass-panel-accent rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[rgba(var(--accent-rgb),0.16)] border border-[rgba(var(--accent-rgb),0.35)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                    <Terminal className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[var(--accent-bright)]">
                      FULL-STACK DATABASE ARCHITECTURE
                    </p>
                    <p className="mt-1 text-sm text-white/85">
                      <span className="text-white font-semibold">React (Lazy Loaded)</span> +{' '}
                      <span className="text-white font-semibold">Spring Boot (Java 21)</span> +{' '}
                      <span className="text-white font-semibold">Supabase PostgreSQL</span> with server-side pagination, BCrypt Admin CMS, and live AI sync.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsAdminOpen(true)}
                  className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 bg-black/40 hover:border-[rgba(var(--accent-rgb),0.55)] text-xs font-semibold text-white/90 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[var(--accent-bright)]" />
                  Open Admin
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── WORK / PROJECTS SECTION (Server Pagination + Search) ──────── */}
      <section id="work" className="py-16 sm:py-20 lg:py-24 border-t border-white/[0.06] relative">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <SectionEyebrow number="02" label="FEATURED PROJECTS & RESEARCH" />
              <h2 className="font-display text-[2rem] sm:text-5xl uppercase text-white leading-[0.98] break-words">
                SYSTEMS BUILT FOR <span className="text-accent-gradient">REAL PROBLEMS</span>
              </h2>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search projects or tech..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white/[0.04] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--accent)]"
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setProjectPage(0);
                    }}
                    className={`px-4 py-2 rounded-lg text-[11px] font-semibold tracking-[0.14em] uppercase transition-all cursor-pointer ${
                      active
                        ? 'btn-accent-glow text-white'
                        : 'border border-white/12 bg-white/[0.03] text-white/65 hover:text-white hover:border-white/30'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            <span className="font-mono-tech text-[11px] text-white/45">
              {totalProjectsShown} project{totalProjectsShown === 1 ? '' : 's'}
            </span>
          </div>

          {/* Project Grid with Skeleton Loading */}
          {pageData.loading && !displayedProjects.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-2xl border border-white/10 bg-white/[0.03] animate-pulse"
                />
              ))}
            </div>
          ) : displayedProjects.length === 0 ? (
            <div className="glass-panel rounded-2xl p-12 text-center">
              <p className="text-sm text-white/65">No projects matched your search/filter.</p>
              <button
                onClick={() => {
                  setSearchInput('');
                  setSelectedCategory('All');
                  setProjectPage(0);
                }}
                className="mt-4 px-4 py-2 rounded-lg border border-white/15 text-xs text-[var(--accent-bright)] hover:bg-white/5 cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 transition-opacity ${pageData.loading ? 'opacity-65' : 'opacity-100'}`}>
              {displayedProjects.map((project, idx) => (
                <motion.article
                  key={project.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ delay: idx * 0.04 }}
                  onClick={() => setSelectedProject(project)}
                  className="glass-panel rounded-2xl p-6 flex flex-col justify-between group cursor-pointer hover:border-[rgba(var(--accent-rgb),0.48)] hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
                >
                  <div
                    className="pointer-events-none absolute -top-16 -right-16 w-40 h-40 rounded-full opacity-0 group-hover:opacity-20 blur-3xl transition-opacity duration-500"
                    style={{ background: 'var(--accent)' }}
                  />

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-md bg-[rgba(var(--accent-rgb),0.12)] border border-[rgba(var(--accent-rgb),0.28)] font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-bright)]">
                        {project.category}
                      </span>
                      <span className="font-mono-tech text-[11px] text-white/40">{project.year}</span>
                    </div>

                    {project.status && (
                      <p className="font-mono-tech text-[10px] uppercase tracking-wider text-white/45 mb-2">
                        {project.status}
                      </p>
                    )}

                    <h3 className="font-display text-2xl uppercase tracking-wide text-white group-hover:text-[var(--accent-bright)] transition-colors leading-tight">
                      {project.title}
                    </h3>
                    <p className="mt-3 text-xs leading-relaxed text-white/60">
                      {project.summary}
                    </p>

                    {project.metrics && (
                      <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-mono-tech text-emerald-300/85">
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>{project.metrics}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/[0.08]">
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {(project.tech || []).slice(0, 4).map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] font-mono-tech text-[10px] text-white/65"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.15em] text-white/75 group-hover:text-[var(--accent-bright)] transition-colors">
                      <span>Inspect Architecture</span>
                      <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}

          {/* Server-Side Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                disabled={projectPage <= 0}
                onClick={() => setProjectPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs text-white/80 hover:border-[var(--accent)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <span className="font-mono-tech text-xs text-white/60 px-3">
                Page <span className="text-white font-semibold">{projectPage + 1}</span> of{' '}
                {totalPages}
              </span>
              <button
                disabled={projectPage >= totalPages - 1}
                onClick={() => setProjectPage((p) => Math.min(totalPages - 1, p + 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-white/12 bg-white/[0.03] text-xs text-white/80 hover:border-[var(--accent)] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Dedicated MSAF-Net Research Spotlight (hidden automatically if removed in Admin) */}
          {msafProject && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="mt-12 glass-panel-accent rounded-2xl p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <div className="inline-flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--accent-bright)]">
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Deep Learning Research Spotlight · IEEE Conference Goal</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl uppercase text-white">
                    {msafProject.title}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-white/70">
                    {msafProject.summary}
                  </p>
                  <p className="font-mono-tech text-[10px] text-amber-300/85">
                    Note: Experimental metrics below are from the reported subject-level test split — not clinically validated diagnostic performance or an accepted IEEE publication.
                  </p>
                </div>
                <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                  {[
                    { value: '88.12%', label: 'Test AUROC' },
                    { value: '80.39%', label: 'Test Accuracy' },
                    { value: '80.20%', label: 'Macro F1-Score' },
                    { value: '3.349M', label: 'Model Params' },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl bg-black/50 border border-white/10 p-4 text-center"
                    >
                      <div className="font-display text-2xl sm:text-3xl text-accent-gradient">
                        {m.value}
                      </div>
                      <div className="mt-1 font-mono-tech text-[10px] uppercase tracking-wider text-white/50">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Additional Projects Compact Grid */}
          {portfolio.additionalProjects?.length > 0 && (
            <div className="mt-14">
              <p className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-white/45 mb-5">
                Additional Projects &amp; Explorations
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {portfolio.additionalProjects.map((ap) => (
                  <a
                    key={ap.id}
                    href={ap.repoUrl || 'https://github.com/GTK18062005'}
                    target="_blank"
                    rel="noreferrer"
                    className="glass-panel rounded-xl p-4 hover:border-[rgba(var(--accent-rgb),0.4)] transition-colors block"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-2">
                      <h4 className="text-sm font-semibold text-white">{ap.title}</h4>
                      <span className="font-mono-tech text-[10px] text-[var(--accent-bright)] sm:shrink-0">
                        {ap.tech}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-white/55">{ap.description}</p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── SKILLS SECTION ────────────────────────────────────────────── */}
      <section id="skills" className="py-16 sm:py-20 lg:py-24 border-t border-white/[0.06] relative">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="mb-10 sm:mb-12">
            <SectionEyebrow number="03" label="CAPABILITIES" />
            <h2 className="font-display text-[2rem] sm:text-5xl uppercase text-white leading-[0.98]">
              TECHNICAL <span className="text-accent-gradient">SKILLS</span>
            </h2>
            <p className="mt-2 font-mono-tech text-[11px] text-white/45">
              Synced live from PostgreSQL — core Java/Spring Boot strengths alongside tools explored in projects &amp; research.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {skillCategories.map((cat) => {
              const items = portfolio.skills.filter((s) => s.category === cat);
              return (
                <div key={cat} className="glass-panel rounded-2xl p-6 sm:p-7">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="font-display text-xl uppercase tracking-wider text-white">
                      {cat}
                    </h3>
                    <span className="font-mono-tech text-[11px] text-[var(--accent-bright)]">
                      {items.length} skills
                    </span>
                  </div>
                  <div className="space-y-4">
                    {items.map((skill) => (
                      <div key={skill.id}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-white/85">{skill.name}</span>
                          <span className="font-mono-tech text-[11px] text-white/50">
                            {skill.level}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${skill.level}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, ease: 'easeOut' }}
                            className="h-full rounded-full"
                            style={{
                              background:
                                'linear-gradient(90deg, var(--accent-deep), var(--accent-bright))',
                              boxShadow: '0 0 12px rgba(var(--accent-rgb), 0.55)',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── EXPERIENCE & EDUCATION TIMELINE ───────────────────────────── */}
      <section id="experience" className="py-16 sm:py-20 lg:py-24 border-t border-white/[0.06] relative">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="mb-10 sm:mb-12">
            <SectionEyebrow number="04" label="JOURNEY" />
            <h2 className="font-display text-[2rem] sm:text-5xl uppercase text-white leading-[0.98]">
              EXPERIENCE &amp; <span className="text-accent-gradient">EDUCATION</span>
            </h2>
          </div>

          <div className="relative pl-5 sm:pl-10 space-y-6 sm:space-y-8 before:content-[''] before:absolute before:left-[6px] sm:before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-[var(--accent)] before:via-[var(--accent)]/40 before:to-transparent">
            {portfolio.experience.map((exp) => (
              <motion.div
                key={exp.id}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                className="relative glass-panel rounded-2xl p-4 sm:p-7 hover:border-[rgba(var(--accent-rgb),0.4)] transition-colors"
              >
                <span className="absolute -left-[21px] sm:-left-[37px] top-6 sm:top-7 w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-[var(--accent)] ring-4 ring-[#050505] shadow-[0_0_16px_rgba(var(--accent-rgb),0.9)]" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <h3 className="font-display text-2xl uppercase tracking-wide text-white">
                      {exp.role}
                    </h3>
                    <p className="inline-flex items-center gap-2 text-xs font-medium text-[var(--accent-bright)] mt-0.5">
                      <Briefcase className="w-3.5 h-3.5" />
                      {exp.company} · {exp.location}
                    </p>
                  </div>
                  <span className="self-start px-3 py-1 rounded-lg bg-white/[0.04] border border-white/10 font-mono-tech text-[11px] text-white/70">
                    {exp.period}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-white/65">{exp.summary}</p>
                {exp.bullets?.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {exp.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs text-white/70">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)] shrink-0" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            ))}
          </div>

          {/* Achievements & Certifications */}
          {(portfolio.achievements?.length > 0 || portfolio.certifications?.length > 0) && (
            <div className="mt-20 space-y-10">
              <div>
                <SectionEyebrow number="05" label="RECOGNITION & CREDENTIALS" />
                <h2 className="font-display text-3xl sm:text-4xl uppercase text-white">
                  ACHIEVEMENTS &amp; <span className="text-accent-gradient">CERTIFICATIONS</span>
                </h2>
              </div>

              {portfolio.achievements?.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {portfolio.achievements.map((ac) => (
                    <div
                      key={ac.id}
                      className="glass-panel rounded-2xl p-5 flex items-start gap-4 hover:border-[rgba(var(--accent-rgb),0.4)] transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.3)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[var(--accent-bright)]">
                          {ac.meta}
                        </p>
                        <h3 className="text-sm font-semibold text-white mt-0.5">{ac.title}</h3>
                        <p className="text-xs text-white/60 mt-1 leading-relaxed">
                          {ac.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {portfolio.certifications?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {portfolio.certifications.map((cert) => {
                    const inner = (
                      <>
                        <Award className="w-4 h-4 text-[var(--accent-bright)] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{cert.title}</p>
                          <p className="font-mono-tech text-[10px] text-white/50 truncate">
                            {cert.issuer}
                          </p>
                        </div>
                      </>
                    );
                    return cert.credentialUrl ? (
                      <a
                        key={cert.id}
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="glass-panel rounded-xl px-4 py-3.5 flex items-center gap-3 hover:border-[rgba(var(--accent-rgb),0.45)] transition-colors"
                      >
                        {inner}
                      </a>
                    ) : (
                      <div
                        key={cert.id}
                        className="glass-panel rounded-xl px-4 py-3.5 flex items-center gap-3"
                      >
                        {inner}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ─── CONTACT SECTION ───────────────────────────────────────────── */}
      <section id="contact" className="py-16 sm:py-20 lg:py-24 border-t border-white/[0.06] relative">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            <div className="lg:col-span-5 space-y-5">
              <div>
                <SectionEyebrow number="06" label="GET IN TOUCH" />
                <h2 className="font-display text-[2.2rem] sm:text-5xl uppercase leading-[0.96] text-white">
                  LET&apos;S BUILD SOMETHING <span className="text-accent-gradient">BOLD.</span>
                </h2>
                <p className="mt-4 font-mono-tech text-[13px] leading-relaxed text-white/60">
                  Open to Java Backend, Spring Boot, Full-Stack &amp; SDE Intern/Fresher roles across Hyderabad, Chennai, Vijayawada, India, or Remote.
                </p>
              </div>

              <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.3)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono-tech uppercase tracking-widest text-white/45">
                      Email
                    </p>
                    <p className="text-xs sm:text-sm font-medium text-white break-all">
                      {portfolio.socials.email}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleCopy('email', portfolio.socials.email)}
                  className="px-3 py-2 rounded-lg border border-white/15 bg-white/[0.04] hover:border-[rgba(var(--accent-rgb),0.5)] text-xs text-white/80 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copiedKey === 'email' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              {portfolio.socials.phone && (
                <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.3)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono-tech uppercase tracking-widest text-white/45">
                        Phone
                      </p>
                      <p className="text-xs sm:text-sm font-medium text-white break-all">
                        {portfolio.socials.phone}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopy('phone', portfolio.socials.phone)}
                    className="px-3 py-2 rounded-lg border border-white/15 bg-white/[0.04] hover:border-[rgba(var(--accent-rgb),0.5)] text-xs text-white/80 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedKey === 'phone' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="flex items-center gap-3">
                <a
                  href={portfolio.socials.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 glass-panel rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-xs font-medium text-white/75 hover:text-white hover:border-[rgba(var(--accent-rgb),0.45)] transition-colors"
                >
                  <Github className="w-4 h-4 text-[var(--accent-bright)]" />
                  GitHub
                </a>
                <a
                  href={portfolio.socials.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 glass-panel rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-xs font-medium text-white/75 hover:text-white hover:border-[rgba(var(--accent-rgb),0.45)] transition-colors"
                >
                  <Linkedin className="w-4 h-4 text-[var(--accent-bright)]" />
                  LinkedIn
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                className="glass-panel-accent rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-white/55 mb-2">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      placeholder="Recruiter / Hiring Manager"
                      className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-white/55 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      placeholder="you@company.com"
                      className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-white/55 mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={formState.subject}
                    onChange={(e) => setFormState({ ...formState, subject: e.target.value })}
                    placeholder="Java Backend / Spring Boot Role"
                    className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] uppercase tracking-[0.18em] text-white/55 mb-2">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    value={formState.body}
                    onChange={(e) => setFormState({ ...formState, body: e.target.value })}
                    placeholder="Share role details, project idea, or interview availability..."
                    className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--accent)] resize-none"
                  />
                </div>

                {formStatus && (
                  <div
                    className={`px-4 py-3 rounded-xl text-xs font-medium border ${
                      formStatus.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                        : 'bg-red-500/10 border-red-500/35 text-red-300'
                    }`}
                  >
                    {formStatus.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-accent-glow w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl text-xs font-bold uppercase tracking-[0.16em] text-white disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/[0.08] py-8 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom))] bg-[#040404]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
            <BrandMonogram initials={portfolio.brand.initials} className="w-8 h-7 shrink-0" />
            <span className="font-mono-tech text-[11px] text-white/45">
              © {new Date().getFullYear()} {portfolio.brand.fullName || portfolio.brand.name}. React + Spring Boot + PostgreSQL.
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5 text-[11px] font-mono-tech uppercase tracking-wider text-white/55">
            <button
              onClick={() => setIsChatOpen(true)}
              className="hover:text-[var(--accent-bright)] transition-colors cursor-pointer"
            >
              MyAI Chatbot
            </button>
            <button
              onClick={() => setIsAdminOpen(true)}
              className="hover:text-[var(--accent-bright)] transition-colors cursor-pointer"
            >
              Admin Access
            </button>
            <a href="#top" className="hover:text-white transition-colors">
              Back to Top ↑
            </a>
          </div>
        </div>
      </footer>

      {/* ─── PROJECT DETAIL MODAL ──────────────────────────────────────── */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-panel-accent rounded-2xl max-w-2xl w-full p-5 sm:p-8 relative max-h-[90dvh] overflow-y-auto"
            >
              <button
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="absolute top-4 right-4 sm:top-5 sm:right-5 w-9 h-9 rounded-full border border-white/15 bg-black/50 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <span className="inline-block pr-10 px-3 py-1 rounded-md bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.3)] font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[var(--accent-bright)]">
                {selectedProject.category} · {selectedProject.year}
                {selectedProject.status ? ` · ${selectedProject.status}` : ''}
              </span>

              <h3 className="mt-4 pr-8 font-display text-2xl sm:text-4xl uppercase text-white break-words">
                {selectedProject.title}
              </h3>

              <p className="mt-4 text-sm leading-relaxed text-white/75">
                {selectedProject.description || selectedProject.summary}
              </p>

              {selectedProject.metrics && (
                <div className="mt-5 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono-tech text-emerald-300">
                  Highlights: {selectedProject.metrics}
                </div>
              )}

              <div className="mt-6">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/45 mb-2.5">
                  Technologies Used
                </p>
                <div className="flex flex-wrap gap-2">
                  {(selectedProject.tech || []).map((t) => (
                    <span
                      key={t}
                      className="px-3 py-1 rounded-lg bg-white/[0.05] border border-white/12 font-mono-tech text-xs text-white/80"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={selectedProject.repoUrl || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-accent-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-white"
                >
                  <Github className="w-4 h-4" />
                  GitHub Repo
                </a>
                {selectedProject.liveUrl && selectedProject.liveUrl !== selectedProject.repoUrl && (
                  <a
                    href={selectedProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:border-white/35 text-xs font-bold uppercase tracking-wider text-white/90"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Live Preview
                  </a>
                )}
                <button
                  onClick={() => {
                    setSelectedProject(null);
                    setIsChatOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[rgba(var(--accent-rgb),0.4)] bg-[rgba(var(--accent-rgb),0.08)] text-xs font-semibold text-[var(--accent-bright)] cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  Ask MyAI about this
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
