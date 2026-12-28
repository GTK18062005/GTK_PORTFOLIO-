import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Minus,
  RotateCcw,
  Send,
  Sparkles,
  User,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { checkBackendHealth, sendChatMessage } from '../services/chatService';

function renderRichText(text) {
  if (!text) return null;
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} className="font-semibold text-white">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={idx}
                className="px-1.5 py-0.5 rounded bg-white/10 font-mono-tech text-[11px] text-[var(--accent-bright)]"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </p>
    );
  });
}

export default function ChatbotWidget() {
  const { portfolio, isChatOpen, setIsChatOpen, logChatInteraction, refreshUnansweredDb } =
    usePortfolio();
  const { chatbot } = portfolio;

  const [sessionId] = useState(
    () => `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  );
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: chatbot.welcomeMessage,
      source: 'welcome',
      suggestions: chatbot.quickPrompts || [],
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [backendStatus, setBackendStatus] = useState({ online: false, provider: 'checking' });
  const [copiedId, setCopiedId] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (isChatOpen) {
      setTimeout(() => inputRef.current?.focus(), 180);
      checkBackendHealth(chatbot.apiBaseUrl).then(setBackendStatus);
    }
  }, [isChatOpen, chatbot.apiBaseUrl]);

  // Allow pressing Escape to collapse expanded view
  useEffect(() => {
    if (!isChatOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isExpanded) {
        setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isChatOpen, isExpanded]);

  // Keep welcome text synced if edited in Admin
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome'
          ? { ...m, text: chatbot.welcomeMessage, suggestions: chatbot.quickPrompts || [] }
          : m
      )
    );
  }, [chatbot.welcomeMessage, chatbot.quickPrompts]);

  const handleSend = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    const result = await sendChatMessage({
      message: text,
      sessionId,
      history: nextHistory,
      portfolio,
    });

    if (result.fromBackend) {
      setBackendStatus((prev) => ({ ...prev, online: true, provider: result.source }));
    }

    const botMsg = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: result.reply,
      source: result.source,
      ragMode: result.ragMode,
      retrievedCount: result.retrievedChunks?.length || 0,
      suggestions: result.suggestions || [],
      timestamp: result.timestamp,
      fromBackend: result.fromBackend,
    };
    setMessages((prev) => [...prev, botMsg]);
    setLoading(false);

    logChatInteraction({
      sessionId,
      userMessage: text,
      botReply: result.reply,
      source: result.source,
      fromBackend: result.fromBackend,
    });

    if (result.unanswered) {
      refreshUnansweredDb?.();
    }
  };

  const handleReset = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: chatbot.welcomeMessage,
        source: 'welcome',
        suggestions: chatbot.quickPrompts || [],
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleCopy = (id, text) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <>
      {/* Floating Glowing AI Chatbot Launcher Button */}
      <AnimatePresence>
        {!isChatOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsChatOpen(true)}
            aria-label="Open AI Chatbot"
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] sm:bottom-6 sm:right-6 z-40 group flex items-center gap-2.5 pl-3.5 pr-3.5 sm:pr-4 py-3 rounded-full btn-accent-glow text-white cursor-pointer"
          >
            <span className="relative flex items-center justify-center w-8 h-8 rounded-full bg-black/25">
              <Bot className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#050505] animate-pulse" />
            </span>
            <span className="hidden sm:inline font-mono-tech text-[11px] font-semibold uppercase tracking-wider">
              Ask AI
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Expandable Obsidian Glassmorphic Chat Panel */}
      <AnimatePresence>
        {isChatOpen && (
          <>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsExpanded(false)}
                className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm"
              />
            )}
            <motion.div
              layout
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.95 }}
              transition={{ type: 'spring', damping: 26, stiffness: 280 }}
              className={`fixed z-50 rounded-2xl overflow-hidden flex flex-col border border-[rgba(var(--accent-rgb),0.38)] bg-[#08080a]/95 backdrop-blur-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85),0_0_40px_rgba(var(--accent-rgb),0.16)] transition-all duration-300 ${
                isExpanded
                  ? 'inset-2 sm:inset-6 lg:inset-10 max-w-[1120px] mx-auto max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-3rem)]'
                  : 'inset-2 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[410px] sm:h-[min(600px,calc(100dvh-4.5rem))] max-h-[calc(100dvh-1rem)]'
              }`}
            >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-white/10 bg-gradient-to-r from-[rgba(var(--accent-rgb),0.16)] via-black/40 to-transparent flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-10 h-10 rounded-xl bg-[rgba(var(--accent-rgb),0.18)] border border-[rgba(var(--accent-rgb),0.45)] flex items-center justify-center text-[var(--accent-bright)] shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-lg uppercase tracking-wide text-white leading-none truncate">
                    {chatbot.botName}
                  </h3>
                  <div className="mt-1 flex items-center gap-1.5 font-mono-tech text-[10px]">
                    {backendStatus.online ? (
                      <>
                        <Wifi className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300 truncate">
                          Online · Ready to help
                        </span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3 h-3 text-amber-400" />
                        <span className="text-amber-300/90 truncate">
                          Online · Quick Mode
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={handleReset}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setIsExpanded((prev) => !prev)}
                  title={isExpanded ? 'Exit expanded view' : 'Expand chat'}
                  aria-label={isExpanded ? 'Collapse chat window' : 'Expand chat window'}
                  className={`w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors ${
                    isExpanded
                      ? 'text-[var(--accent-bright)] bg-[rgba(var(--accent-rgb),0.12)]'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {isExpanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  onClick={() => {
                    setIsExpanded(false);
                    setIsChatOpen(false);
                  }}
                  title="Minimize"
                  aria-label="Minimize chat"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => {
                    setIsExpanded(false);
                    setIsChatOpen(false);
                  }}
                  title="Close"
                  aria-label="Close chat"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`flex items-end gap-2 ${
                        isExpanded ? 'max-w-[78%]' : 'max-w-[90%]'
                      } ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                          isUser
                            ? 'bg-white/10 border-white/15 text-white/80'
                            : 'bg-[rgba(var(--accent-rgb),0.16)] border-[rgba(var(--accent-rgb),0.35)] text-[var(--accent-bright)]'
                        }`}
                      >
                        {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                      </div>

                      <div
                        className={`relative group rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed break-words overflow-hidden ${
                          isUser
                            ? 'bg-[var(--accent)] text-white rounded-br-sm'
                            : 'bg-white/[0.05] border border-white/10 text-white/85 rounded-bl-sm'
                        }`}
                      >
                        {isUser ? msg.text : renderRichText(msg.text)}
                        {!isUser && msg.id !== 'welcome' && (
                          <button
                            onClick={() => handleCopy(msg.id, msg.text)}
                            title="Copy reply"
                            className="absolute -top-2 -right-2 w-6 h-6 rounded-md bg-[#111] border border-white/15 flex items-center justify-center text-white/60 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Quick Suggestion Chips */}
                    {!isUser && msg.suggestions?.length > 0 && msg.id === messages[messages.length - 1].id && (
                      <div className="mt-2.5 ml-9 flex flex-wrap gap-1.5">
                        {msg.suggestions.map((chip) => (
                          <button
                            key={chip}
                            onClick={() => handleSend(chip)}
                            className="px-2.5 py-1.5 rounded-lg border border-[rgba(var(--accent-rgb),0.3)] bg-[rgba(var(--accent-rgb),0.08)] hover:bg-[rgba(var(--accent-rgb),0.2)] text-[11px] text-white/85 transition-colors cursor-pointer text-left"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[rgba(var(--accent-rgb),0.16)] border border-[rgba(var(--accent-rgb),0.35)] flex items-center justify-center text-[var(--accent-bright)]">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white/[0.05] border border-white/10 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)] animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)] animate-bounce"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[var(--accent-bright)] animate-bounce"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Input Footer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 bg-black/50 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about projects, skills, resume..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white/[0.05] border border-white/12 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl btn-accent-glow flex items-center justify-center text-white disabled:opacity-40 disabled:pointer-events-none cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

