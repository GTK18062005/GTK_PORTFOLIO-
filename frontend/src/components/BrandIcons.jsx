import React from 'react';
import {
  Brain,
  Code2,
  Braces,
  UserCheck,
  Rocket,
  Star,
  Cpu,
  Terminal,
  Sparkles,
  Award,
  Zap,
  Globe,
} from 'lucide-react';

export function DynamicIcon({ name, className = 'w-5 h-5' }) {
  switch ((name || '').toLowerCase()) {
    case 'brain':
      return <Brain className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'braces':
      return <Braces className={className} />;
    case 'user':
      return <UserCheck className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'globe':
      return <Globe className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

/**
 * Custom geometric glowing monogram icon echoing the reference header logo.
 */
export function BrandMonogram({ initials = 'TR', className = 'w-9 h-9' }) {
  const letters = (initials || 'TR').slice(0, 2).toUpperCase();
  return (
    <div
      className={`relative flex items-center justify-center rounded-lg select-none ${className}`}
      style={{
        filter: 'drop-shadow(0 0 12px rgba(var(--accent-rgb), 0.55))',
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 44 40" className="w-full h-full" fill="none">
        <defs>
          <linearGradient id="monoGrad" x1="0" y1="0" x2="44" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--accent-bright)" />
            <stop offset="100%" stopColor="var(--accent-deep)" />
          </linearGradient>
        </defs>
        <path
          d="M3 8L11 4L21 16L13 20L3 8Z"
          fill="url(#monoGrad)"
          opacity="0.22"
        />
        <text
          x="22"
          y="29"
          textAnchor="middle"
          fontFamily="Anton, Impact, sans-serif"
          fontSize="27"
          letterSpacing="-1"
          fill="url(#monoGrad)"
        >
          {letters}
        </text>
      </svg>
    </div>
  );
}

/**
 * Crisp inline brand-style SVG icons for the hero "TECH I WORK WITH" strip.
 */
export function TechBadgeIcon({ name }) {
  const key = name.toLowerCase();
  if (key.includes('react')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#61dafb" strokeWidth="1.6">
        <circle cx="12" cy="12" r="2.2" fill="#61dafb" stroke="none" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" />
      </svg>
    );
  }
  if (key.includes('node')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <path d="M12 2.5L20.5 7.2V16.8L12 21.5L3.5 16.8V7.2L12 2.5Z" stroke="#68a063" strokeWidth="1.8" />
        <text x="12" y="15.2" textAnchor="middle" fontSize="8" fontWeight="700" fill="#68a063" fontFamily="Inter, sans-serif">
          JS
        </text>
      </svg>
    );
  }
  if (key.includes('mongo')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <path
          d="M12 2.5C15.5 7.2 17.5 10.6 17.5 14C17.5 17.4 15.1 19.6 12.6 20.5V22H11.4V20.5C8.9 19.6 6.5 17.4 6.5 14C6.5 10.6 8.5 7.2 12 2.5Z"
          fill="#47a248"
        />
        <path d="M12 7.5V20" stroke="#c8f7c5" strokeWidth="0.9" />
      </svg>
    );
  }
  if (key.includes('typescript')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="#3178c6" />
        <text x="12.6" y="17.2" textAnchor="middle" fontSize="10.2" fontWeight="800" fill="#fff" fontFamily="Inter, sans-serif">
          TS
        </text>
      </svg>
    );
  }
  if (key.includes('tailwind')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#38bdf8">
        <path d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.09 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.15 14.5 6 12 6zM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.09 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.15 9.5 12 7 12z" />
      </svg>
    );
  }
  if (key.includes('spring')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <circle cx="12" cy="12" r="9.5" fill="#6db33f" />
        <path
          d="M16.8 8.3c-.6 4.7-3.4 8-8 8.2-1 .1-2-.2-2.7-.7 1.4-2.1 4.1-4.8 7.5-6.1-2.5.4-5.2 2-6.8 4.1-.2-.6-.3-1.2-.3-1.8 0-3.2 2.6-5.7 5.8-5.7 1.7 0 3.3.7 4.5 2z"
          fill="#fff"
        />
      </svg>
    );
  }
  if (key.includes('java')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <path d="M9.5 16.5c2 .6 5.4.5 7.2-.2M8.5 13.8c2.6.7 6.8.5 8.5-.3" stroke="#f89820" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M12.2 3.5c1.5 1.8-.9 3.1-.4 4.8.3.9 1.3 1.4 1.2 2.5" stroke="#5382a1" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M14.8 5c.9 1.2-.4 2.1 0 3.3" stroke="#f89820" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M7.5 19.2c3.2.8 7.7.8 10.2-.2" stroke="#5382a1" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (key.includes('mysql') || key.includes('postgres') || key.includes('sql')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#38bdf8" strokeWidth="1.7">
        <ellipse cx="12" cy="6.5" rx="7" ry="3" />
        <path d="M5 6.5v11c0 1.66 3.13 3 7 3s7-1.34 7-3v-11" />
        <path d="M5 12c0 1.66 3.13 3 7 3s7-1.34 7-3" />
      </svg>
    );
  }
  if (key.includes('python')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
        <path d="M12 3.2c-3.5 0-3.3 1.5-3.3 1.5v2.2h3.4v.8H7.2S4.5 7.4 4.5 11.4c0 4 2.3 3.9 2.3 3.9h1.4v-1.8s-.1-2.3 2.3-2.3h3.5s2.2 0 2.2-2.1V5.3S16.5 3.2 12 3.2z" fill="#3776ab" />
        <path d="M12 20.8c3.5 0 3.3-1.5 3.3-1.5v-2.2h-3.4v-.8h4.9s2.7.3 2.7-3.7c0-4-2.3-3.9-2.3-3.9h-1.4v1.8s.1 2.3-2.3 2.3h-3.5s-2.2 0-2.2 2.1v3.8s-.3 2.1 4.2 2.1z" fill="#ffd43b" />
        <circle cx="10.2" cy="5.4" r="0.7" fill="#fff" />
        <circle cx="13.8" cy="18.6" r="0.7" fill="#fff" />
      </svg>
    );
  }
  if (key.includes('docker')) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#2496ed" strokeWidth="1.6">
        <rect x="4" y="10" width="3" height="2.8" />
        <rect x="7.5" y="10" width="3" height="2.8" />
        <rect x="11" y="10" width="3" height="2.8" />
        <rect x="7.5" y="6.8" width="3" height="2.8" />
        <rect x="11" y="6.8" width="3" height="2.8" />
        <path d="M2.5 13.8h14.6c1.2-.1 2.3-.7 2.9-1.7-1.1-.4-2-.2-2.7.3-.3 4.8-3.6 7-8.2 7-3.9 0-6.6-1.9-6.6-5.6z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return <Code2 className="w-5 h-5 text-[var(--accent-bright)]" />;
}

