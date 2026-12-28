import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Menu,
  X,
  ShieldCheck,
  Sparkles,
  Bot,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { BrandMonogram } from './BrandIcons';

const NAV_ITEMS = [
  { id: 'about', label: 'ABOUT' },
  { id: 'work', label: 'WORK' },
  { id: 'skills', label: 'SKILLS' },
  { id: 'experience', label: 'EXPERIENCE' },
  { id: 'contact', label: 'CONTACT' },
];

export default function Navbar() {
  const {
    portfolio,
    setIsChatOpen,
    setIsAdminOpen,
    unreadCount,
    isAdminAuthenticated,
  } = usePortfolio();

  const [activeId, setActiveId] = useState('work');
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 32);
      const offsets = NAV_ITEMS.map((item) => {
        const el = document.getElementById(item.id);
        if (!el) return { id: item.id, top: Infinity };
        return { id: item.id, top: Math.abs(el.getBoundingClientRect().top - 140) };
      });
      if (window.scrollY < 260) {
        setActiveId('work');
        return;
      }
      offsets.sort((a, b) => a.top - b.top);
      if (offsets[0]) setActiveId(offsets[0].id);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id) => {
    setDrawerOpen(false);
    setActiveId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-[#050505]/85 backdrop-blur-xl border-b border-white/[0.07] py-3.5'
            : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-[1380px] mx-auto px-3.5 sm:px-8 lg:px-12 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Monogram + Name */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 sm:gap-3 group shrink-0"
          >
            <BrandMonogram
              initials={portfolio.brand.initials}
              className="w-9 h-8 sm:w-10 sm:h-9 transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-display text-base sm:text-lg tracking-wider text-white/95 uppercase hidden sm:inline whitespace-nowrap">
              {portfolio.brand.name}
            </span>
          </a>

          {/* Center Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-9">
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className={`relative text-[11px] font-semibold tracking-[0.2em] uppercase transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[var(--accent-bright)]'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="navActiveDot"
                      className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-5 h-[2px] rounded-full bg-[var(--accent)] shadow-[0_0_10px_rgba(var(--accent-rgb),0.9)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* AI Chatbot Quick Icon */}
            <button
              onClick={() => setIsChatOpen(true)}
              title="Open AI Chatbot"
              aria-label="Open AI Chatbot"
              className="relative flex items-center justify-center w-9 h-9 rounded-full border border-[rgba(var(--accent-rgb),0.4)] bg-[rgba(var(--accent-rgb),0.1)] text-[var(--accent-bright)] hover:bg-[var(--accent)] hover:text-white transition-all cursor-pointer shadow-[0_0_16px_rgba(var(--accent-rgb),0.22)]"
            >
              <Bot className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#050505]" />
            </button>

            {/* Admin Access Icon */}
            <button
              onClick={() => setIsAdminOpen(true)}
              title="Admin Access Portal"
              aria-label="Open Admin Access Portal"
              className={`relative flex items-center justify-center w-9 h-9 rounded-full border transition-all cursor-pointer ${
                isAdminAuthenticated
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-white/15 bg-white/[0.04] text-white/75 hover:border-[rgba(var(--accent-rgb),0.6)] hover:text-[var(--accent-bright)]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Let's Connect Button */}
            <button
              onClick={() => scrollTo('contact')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 bg-white/[0.03] hover:border-[rgba(var(--accent-rgb),0.55)] hover:bg-[rgba(var(--accent-rgb),0.08)] text-[11px] font-semibold tracking-[0.16em] uppercase text-white/90 transition-all cursor-pointer"
            >
              <span>LET&apos;S CONNECT</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
            </button>

            {/* Hamburger / Menu Drawer Button */}
            <button
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="flex items-center justify-center w-9 h-9 rounded-full border border-white/15 bg-white/[0.04] text-white/80 hover:border-white/35 hover:text-white transition-all cursor-pointer"
            >
              {drawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Quick Menu Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-[320px] max-w-[90vw] max-h-[100dvh] overflow-y-auto bg-[#09090a] border-l border-white/10 p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <BrandMonogram initials={portfolio.brand.initials} className="w-8 h-7" />
                    <span className="font-display tracking-wider uppercase text-white">
                      {portfolio.brand.name}
                    </span>
                  </div>
                  <button
                    onClick={() => setDrawerOpen(false)}
                    className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="py-6 flex flex-col gap-1.5">
                  {NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => scrollTo(item.id)}
                      className={`w-full text-left px-4 py-3 rounded-xl text-xs font-semibold tracking-[0.2em] uppercase transition-all cursor-pointer flex items-center justify-between ${
                        activeId === item.id
                          ? 'bg-[rgba(var(--accent-rgb),0.14)] text-[var(--accent-bright)] border border-[rgba(var(--accent-rgb),0.3)]'
                          : 'text-white/75 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      {item.label}
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                    </button>
                  ))}
                </div>

                <div className="pt-4 border-t border-white/10 space-y-2.5">
                  <button
                    onClick={() => {
                      setDrawerOpen(false);
                      setIsChatOpen(true);
                    }}
                    className="w-full btn-accent-glow text-white px-4 py-3 rounded-xl text-xs font-semibold tracking-[0.14em] uppercase flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Ask AI Chatbot
                  </button>

                  <button
                    onClick={() => {
                      setDrawerOpen(false);
                      setIsAdminOpen(true);
                    }}
                    className="w-full px-4 py-3 rounded-xl border border-white/15 bg-white/[0.03] hover:border-[rgba(var(--accent-rgb),0.45)] text-xs font-semibold tracking-[0.14em] uppercase text-white/85 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--accent-bright)]" />
                    Admin Access
                    {unreadCount > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[10px] text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-6 border-t border-white/10 text-[11px] font-mono-tech text-white/45 space-y-1">
                <p className="text-white/70">{portfolio.hero.availability}</p>
                <p>{portfolio.socials.email}</p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

