import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Download, MoreHorizontal, Sparkles } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { DynamicIcon, TechBadgeIcon } from './BrandIcons';

export default function HeroSection() {
  const { portfolio, setIsChatOpen } = usePortfolio();
  const { hero, stats, techStrip } = portfolio;

  const leftBadge = hero.badges.find((b) => b.position === 'left') || hero.badges[0];
  const topRightBadge = hero.badges.find((b) => b.position === 'top-right') || hero.badges[1];
  const bottomRightBadge =
    hero.badges.find((b) => b.position === 'bottom-right') || hero.badges[2];

  const handleResumeClick = () => {
    if (hero.resumeUrl && hero.resumeUrl !== '#contact') {
      window.open(hero.resumeUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="top"
      className="relative min-h-[100svh] pt-20 sm:pt-24 pb-8 sm:pb-10 flex flex-col justify-between bg-obsidian-grid overflow-hidden"
    >
      {/* Subtle atmospheric glow orbs */}
      <div
        className="pointer-events-none absolute top-[18%] right-[14%] w-[480px] h-[480px] rounded-full opacity-25 blur-[130px]"
        style={{ background: 'var(--accent)' }}
      />
      <div
        className="pointer-events-none absolute bottom-[8%] left-[-6%] w-[360px] h-[360px] rounded-full opacity-15 blur-[120px]"
        style={{ background: 'var(--accent-deep)' }}
      />

      {/* Main Hero Grid */}
      <div className="relative z-10 max-w-[1380px] w-full mx-auto px-4 sm:px-8 lg:px-12 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-6 items-center pt-4 lg:pt-6">
          {/* Left Copy Column */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 xl:col-span-6 space-y-5 sm:space-y-6"
          >
            {/* Eyebrow */}
            <div className="inline-flex items-center gap-2 sm:gap-2.5 text-[10px] sm:text-[11px] font-semibold tracking-[0.14em] sm:tracking-[0.22em] uppercase text-[var(--accent-bright)] leading-snug">
              <span className="w-2 h-2 rounded-full bg-[var(--accent)] shadow-[0_0_12px_rgba(var(--accent-rgb),0.95)] animate-pulse shrink-0" />
              <span>{hero.eyebrow}</span>
            </div>

            {/* Huge Stacked Display Headline (fluid clamp scales cleanly from 320px phone to ultrawide) */}
            <h1 className="font-display uppercase leading-[0.95] tracking-[0.01em] text-[clamp(2.35rem,9vw,5.15rem)] break-words">
              <span className="block text-white">{hero.headlineLine1}</span>
              <span className="block text-white">{hero.headlineLine2}</span>
              <span className="block text-accent-gradient drop-shadow-[0_0_32px_rgba(var(--accent-rgb),0.22)]">
                {hero.headlineLine3}
              </span>
            </h1>

            {/* Monospace Subtitle */}
            <p className="font-mono-tech text-[12.5px] sm:text-[14px] leading-relaxed text-white/65 max-w-[490px]">
              {hero.subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
              <button
                onClick={() => {
                  const el = document.getElementById('work');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn-accent-glow w-full sm:w-auto justify-center inline-flex items-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-lg text-[11px] sm:text-xs font-bold tracking-[0.16em] uppercase text-white whitespace-nowrap cursor-pointer"
              >
                <span>{hero.ctaPrimary}</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </button>

              <button
                onClick={handleResumeClick}
                className="flex-1 sm:flex-none justify-center inline-flex items-center gap-2 sm:gap-2.5 px-4 sm:px-7 py-3.5 rounded-lg border border-white/15 bg-white/[0.03] hover:border-[rgba(var(--accent-rgb),0.55)] hover:bg-[rgba(var(--accent-rgb),0.08)] text-[10.5px] sm:text-xs font-bold tracking-[0.14em] sm:tracking-[0.16em] uppercase text-white/90 whitespace-nowrap transition-all cursor-pointer"
              >
                <span>{hero.ctaSecondary}</span>
                <Download className="w-4 h-4 text-[var(--accent-bright)] shrink-0" />
              </button>

              {/* Quick AI Assistant CTA pill */}
              <button
                onClick={() => setIsChatOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-lg border border-[rgba(var(--accent-rgb),0.3)] bg-[rgba(var(--accent-rgb),0.06)] hover:bg-[rgba(var(--accent-rgb),0.15)] text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--accent-bright)] whitespace-nowrap transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Ask AI</span>
              </button>
            </div>
          </motion.div>

          {/* Right Portrait (built-in halo ring) + Floating Badges */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 xl:col-span-6 relative flex flex-col items-center justify-center min-h-[260px] sm:min-h-[400px] lg:min-h-[460px]"
          >
            {/* Subtle ambient radial glow matching the portrait's halo */}
            <div
              className="pointer-events-none absolute w-[320px] h-[320px] sm:w-[400px] sm:h-[400px] rounded-full opacity-20 blur-[90px]"
              style={{ background: 'var(--accent)' }}
            />

            {/* Tiny glowing ember sparkles */}
            <span className="absolute top-[12%] left-[18%] w-1 h-1 rounded-full bg-[var(--accent-bright)] shadow-[0_0_8px_var(--accent)] opacity-80" />
            <span className="absolute top-[18%] right-[14%] w-1.5 h-1.5 rounded-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)] opacity-60" />
            <span className="absolute bottom-[24%] left-[10%] w-1 h-1 rounded-full bg-white/70 opacity-60" />
            <span className="absolute bottom-[20%] right-[12%] w-1 h-1 rounded-full bg-[var(--accent-bright)] opacity-70" />

            {/* User Portrait Image with seamless pitch-black blend & clean edge crop */}
            <div className="relative z-10 w-full max-w-[560px] aspect-[16/10] sm:aspect-[16/11] flex items-center justify-center overflow-hidden">
              <img
                src={hero.portraitUrl}
                alt={portfolio.brand.fullName || portfolio.brand.name}
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover object-[50%_18%] scale-[1.18] select-none mix-blend-lighten"
                style={{
                  maskImage:
                    'radial-gradient(ellipse 68% 82% at 50% 48%, #000 52%, rgba(0,0,0,0.6) 76%, transparent 98%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 68% 82% at 50% 48%, #000 52%, rgba(0,0,0,0.6) 76%, transparent 98%)',
                }}
              />
              {/* Soft edge fade vignettes into obsidian canvas */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#050505] to-transparent" />
              <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#050505] to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-transparent" />
            </div>

            {/* Floating Badges — orbit around portrait on tablet/desktop (sm+), clean non-overlapping strip on phones */}
            {leftBadge && (
              <div className="hidden sm:flex animate-float-1 absolute z-20 left-2 md:left-4 lg:-left-2 top-[44%] glass-panel-accent rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 items-center gap-3 min-w-[162px] sm:min-w-[172px] group hover:border-[rgba(var(--accent-rgb),0.6)] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.32)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                  <DynamicIcon name={leftBadge.icon} className="w-4 h-4" />
                </div>
                <span className="font-mono-tech text-[11px] sm:text-xs font-medium text-white/90 leading-tight max-w-[96px]">
                  {leftBadge.label}
                </span>
                <ArrowUpRight className="absolute bottom-1.5 right-1.5 w-3 h-3 text-[var(--accent-bright)]/65 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            )}

            {topRightBadge && (
              <div className="hidden sm:flex animate-float-2 absolute z-20 right-2 md:right-4 lg:-right-2 top-[22%] glass-panel-accent rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 items-center gap-3 min-w-[170px] sm:min-w-[186px] group hover:border-[rgba(var(--accent-rgb),0.6)] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.32)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                  <DynamicIcon name={topRightBadge.icon} className="w-4 h-4" />
                </div>
                <span className="font-mono-tech text-[11px] sm:text-xs font-medium text-white/90 leading-tight max-w-[100px]">
                  {topRightBadge.label}
                </span>
                <ArrowUpRight className="absolute bottom-1.5 right-1.5 w-3 h-3 text-[var(--accent-bright)]/65 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            )}

            {bottomRightBadge && (
              <div className="hidden sm:flex animate-float-3 absolute z-20 right-2 md:right-4 lg:right-0 bottom-[16%] glass-panel-accent rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 items-center gap-3 min-w-[162px] sm:min-w-[178px] group hover:border-[rgba(var(--accent-rgb),0.6)] transition-colors">
                <div className="w-8 h-8 rounded-lg bg-[rgba(var(--accent-rgb),0.14)] border border-[rgba(var(--accent-rgb),0.32)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                  <DynamicIcon name={bottomRightBadge.icon} className="w-4 h-4" />
                </div>
                <span className="font-mono-tech text-[11px] sm:text-xs font-medium text-white/90 leading-tight max-w-[96px]">
                  {bottomRightBadge.label}
                </span>
                <ArrowUpRight className="absolute bottom-1.5 right-1.5 w-3 h-3 text-[var(--accent-bright)]/65 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </div>
            )}

            {/* Mobile-only clean pill strip beneath portrait (keeps face unobstructed on phones) */}
            <div className="flex sm:hidden flex-wrap justify-center gap-2 mt-4 w-full">
              {[leftBadge, topRightBadge, bottomRightBadge].filter(Boolean).map((badge) => (
                <div
                  key={badge.id}
                  className="glass-panel-accent rounded-xl px-3 py-2 inline-flex items-center gap-2"
                >
                  <DynamicIcon name={badge.icon} className="w-3.5 h-3.5 text-[var(--accent-bright)] shrink-0" />
                  <span className="font-mono-tech text-[10.5px] font-medium text-white/90">
                    {badge.label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Center Glassmorphic Stats Bar (clean responsive borders across phone/tablet/desktop) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.25 }}
          className="relative z-20 mt-8 sm:mt-10 lg:mt-6 max-w-[1060px] w-full mx-auto glass-panel rounded-2xl border border-white/10 shadow-[0_18px_50px_rgba(0,0,0,0.65)] overflow-hidden"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4">
            {stats.map((stat, idx) => (
              <div
                key={stat.id}
                className={`flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3.5 px-3 sm:px-5 py-4 sm:py-6 text-center sm:text-left hover:bg-white/[0.02] transition-colors border-white/[0.08] ${
                  idx < 2 ? 'border-b lg:border-b-0' : ''
                } ${idx % 2 === 0 ? 'border-r' : ''} ${idx < 3 ? 'lg:border-r' : 'lg:border-r-0'}`}
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[rgba(var(--accent-rgb),0.12)] border border-[rgba(var(--accent-rgb),0.28)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                  <DynamicIcon name={stat.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xl sm:text-[1.7rem] text-white tracking-wide leading-none">
                    {stat.value}
                  </div>
                  <div className="mt-1 text-[9px] sm:text-[10px] font-semibold tracking-[0.12em] sm:tracking-[0.14em] uppercase text-white/50">
                    {stat.label}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Bottom Scroll Indicator & Tech Strip */}
      <div className="relative z-10 max-w-[1380px] w-full mx-auto px-4 sm:px-8 lg:px-12 mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <button
          onClick={() => {
            const el = document.getElementById('about');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          className="flex items-center gap-3.5 text-[10px] font-semibold tracking-[0.22em] uppercase text-white/55 hover:text-white transition-colors cursor-pointer group"
        >
          <span className="w-5 h-8 rounded-full border border-white/30 flex items-start justify-center p-1">
            <span className="w-1 h-1.5 rounded-full bg-[var(--accent-bright)] animate-scroll-wheel" />
          </span>
          <span>SCROLL TO EXPLORE</span>
          <span className="hidden md:inline-block w-24 h-[1px] bg-gradient-to-r from-[var(--accent)]/80 to-transparent" />
        </button>

        <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-5">
          <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/45">
            TECH I WORK WITH
          </span>
          <div className="flex items-center gap-3">
            {techStrip.slice(0, 6).map((tech) => (
              <div
                key={tech}
                title={tech}
                className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.08] flex items-center justify-center hover:border-[rgba(var(--accent-rgb),0.45)] hover:-translate-y-0.5 transition-all"
              >
                <TechBadgeIcon name={tech} />
              </div>
            ))}
            <button
              onClick={() => {
                const el = document.getElementById('skills');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              title="View all skills"
              className="w-8 h-8 rounded-lg bg-white/[0.03] border border-white/[0.08] flex items-center justify-center text-white/60 hover:text-white hover:border-[rgba(var(--accent-rgb),0.45)] transition-all cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

