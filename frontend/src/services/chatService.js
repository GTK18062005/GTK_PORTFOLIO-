/**
 * Chatbot API client talking to the dedicated Spring Boot backend (/api/chat).
 * Falls back gracefully to a smart local portfolio matcher if the Spring Boot
 * server is offline, so visitors always get an instant, accurate answer.
 */

export async function fetchLivePortfolio(apiBaseUrl = '') {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/portfolio` : '/api/portfolio';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);
    if (res.status === 204 || !res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function saveLivePortfolio(apiBaseUrl = '', portfolioData) {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/portfolio` : '/api/portfolio';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(portfolioData),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { saved: false };
    return await res.json();
  } catch {
    return { saved: false };
  }
}

export async function checkBackendHealth(apiBaseUrl = '') {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/chat/health` : '/api/chat/health';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { online: false, provider: 'offline' };
    const data = await res.json();
    return { online: true, ...data };
  } catch {
    return { online: false, provider: 'offline' };
  }
}

export async function fetchBackendChatHistory(apiBaseUrl = '') {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/chat/history` : '/api/chat/history';
  try {
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function clearBackendChatHistory(apiBaseUrl = '') {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/chat/history` : '/api/chat/history';
  try {
    const res = await fetch(endpoint, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchUnansweredQuestions(apiBaseUrl = '') {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/chat/unanswered` : '/api/chat/unanswered';
  try {
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function resolveUnansweredOnBackend(apiBaseUrl = '', id, payload = {}) {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base
    ? `${base}/api/chat/unanswered/${encodeURIComponent(id)}/resolve`
    : `/api/chat/unanswered/${encodeURIComponent(id)}/resolve`;
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteUnansweredOnBackend(apiBaseUrl = '', id) {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base
    ? `${base}/api/chat/unanswered/${encodeURIComponent(id)}`
    : `/api/chat/unanswered/${encodeURIComponent(id)}`;
  try {
    const res = await fetch(endpoint, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendEmailEscalation({ apiBaseUrl = '', name, email, subject, message, sessionId }) {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/chat/escalate` : '/api/chat/escalate';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, subject, message, sessionId }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    if (!res.ok) {
      return {
        sent: false,
        provider: data?.provider || 'unknown',
        autoReplySent: false,
        message: data?.message || `Email request failed (HTTP ${res.status}).`,
      };
    }
    return {
      sent: Boolean(data?.sent),
      provider: data?.provider || 'unknown',
      autoReplySent: Boolean(data?.autoReplySent),
      message: data?.message || '',
    };
  } catch {
    return {
      sent: false,
      provider: 'offline',
      autoReplySent: false,
      message: 'Could not reach email service right now.',
    };
  }
}

export async function sendChatMessage({ message, sessionId, history, portfolio }) {
  const base = (portfolio?.chatbot?.apiBaseUrl || '').replace(/\/$/, '');
  const endpoint = base ? `${base}/api/chat` : '/api/chat';

  const portfolioContext = {
    name: portfolio.brand.fullName || portfolio.brand.name,
    role: portfolio.hero.eyebrow,
    bio: portfolio.about.bio,
    email: portfolio.socials.email,
    phone: portfolio.socials.phone,
    github: portfolio.socials.github,
    linkedin: portfolio.socials.linkedin,
    location: portfolio.about.location,
    availability: portfolio.hero.availability,
    systemPrompt: portfolio.chatbot.systemPrompt,
    projects: portfolio.projects.map((p) => ({
      title: p.title,
      category: p.category,
      status: p.status,
      year: p.year,
      summary: p.summary,
      tech: p.tech,
      repoUrl: p.repoUrl,
    })),
    skills: portfolio.skills.map((s) => `${s.name} (${s.category} - ${s.level}%)`),
    experience: portfolio.experience.map((e) => `${e.role} at ${e.company} (${e.period})`),
    achievements: (portfolio.achievements || []).map((a) => `${a.title} — ${a.meta}`),
    certifications: (portfolio.certifications || []).map((c) => `${c.title} (${c.issuer})`),
    customFaqs: portfolio.chatbot.customFaqs || [],
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        sessionId,
        history: history.slice(-6).map((h) => ({ role: h.role, content: h.text })),
        portfolioContext,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      return {
        reply: data.reply,
        source: data.source || 'ai',
        ragMode: data.ragMode || '',
        unanswered: Boolean(data.unanswered),
        retrievedChunks: data.retrievedChunks || [],
        suggestions: data.suggestions || [],
        timestamp: data.timestamp || new Date().toISOString(),
        fromBackend: true,
      };
    }
  } catch {
    // Fall through to intelligent local fallback
  }

  return generateLocalFallback(message, portfolio);
}

function generateLocalFallback(rawQuery, portfolio) {
  const q = rawQuery.toLowerCase().trim();
  const name = portfolio.brand.shortName || portfolio.brand.name;

  // 1. Check Admin-configured custom FAQ rules first
  const faqs = portfolio.chatbot.customFaqs || [];
  for (const faq of faqs) {
    const kwList = (faq.keywords || '')
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    if (kwList.some((kw) => q.includes(kw))) {
      return {
        reply: faq.answer,
        source: 'local-kb (custom)',
        suggestions: portfolio.chatbot.quickPrompts.slice(0, 3),
        timestamp: new Date().toISOString(),
        fromBackend: false,
      };
    }
  }

  // 2. Greeting
  if (/^(hi|hello|hey|yo|good morning|good evening|hola)\b/.test(q)) {
    return {
      reply: `Hey there! I'm **${portfolio.chatbot.botName}**. I can walk you through **${name}'s projects**, **tech stack**, **experience**, or **contact details**. What would you like to explore?`,
      source: 'local-kb',
      suggestions: ['What projects has Tharun built?', 'What is his tech stack?', 'How can I contact him?'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 3. Projects / Work
  if (/(project|work|build|built|portfolio|app|demo|github)/.test(q)) {
    const top = portfolio.projects.slice(0, 4);
    const list = top
      .map((p) => `• **${p.title}** (${p.category}, ${p.year}) — ${p.summary}`)
      .join('\n');
    return {
      reply: `${name} has shipped **${portfolio.projects.length} featured builds**. Here are the highlights:\n\n${list}\n\nClick any card in the **Work** section to inspect its architecture and links.`,
      source: 'local-kb',
      suggestions: ['What is his tech stack?', 'Tell me about NovaChat AI', 'Summarize his experience'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 4. Skills / Tech stack
  if (/(skill|tech|stack|language|react|java|spring|node|aws|tailwind|database|mongo|docker)/.test(q)) {
    const grouped = portfolio.skills.reduce((acc, s) => {
      acc[s.category] = acc[s.category] || [];
      acc[s.category].push(`${s.name}`);
      return acc;
    }, {});
    const lines = Object.entries(grouped)
      .map(([cat, items]) => `• **${cat}:** ${items.join(', ')}`)
      .join('\n');
    return {
      reply: `Here is ${name}'s core technical stack:\n\n${lines}`,
      source: 'local-kb',
      suggestions: ['What projects has Tharun built?', 'How is this chatbot built?', 'How can I contact him?'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 5. Experience / Education
  if (/(experience|job|intern|work history|company|education|degree|college|university|b\.?tech)/.test(q)) {
    const list = portfolio.experience
      .map((e) => `• **${e.role}** — ${e.company} *(${e.period})*\n  ${e.summary}`)
      .join('\n\n');
    return {
      reply: `Here is a quick snapshot of ${name}'s background:\n\n${list}`,
      source: 'local-kb',
      suggestions: ['What projects has Tharun built?', 'Download resume', 'How can I contact him?'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 5b. Sports / Leadership / Captaincy
  if (/(kho|kabaddi|kabbadi|captain|sport|leader)/.test(q)) {
    return {
      reply: `Yes! I am an active sports person with strong leadership experience. During my **school days**, I served as the **team captain for both Kho-Kho and Kabaddi**. At **VVIT University**, I serve as the **Kho-Kho captain** — which strengthened my teamwork, discipline, communication under pressure, and decision-making.`,
      source: 'local-kb',
      suggestions: ['How did you start coding?', 'Tell me about BalanceVault'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 5c. Coding Journey / Origin Story
  if (/(start.*cod|c language|quick learner|before b\.?tech|after intermediate|origin|journey)/.test(q)) {
    return {
      reply: `I'm a **quick learner** who started my coding journey with the **C programming language** right after completing my **Intermediate** education and **before joining B.Tech at VVIT**. That early start built my fundamentals and helped me grow rapidly into Java, Spring Boot microservices, React, and AI/RAG.`,
      source: 'local-kb',
      suggestions: ['What sports have you captained?', 'Tell me about BalanceVault'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 6. Contact / Email / Socials
  if (/(contact|email|reach|mail|linkedin|connect|hire|message|call|phone|github)/.test(q)) {
    const phoneLine = portfolio.socials.phone ? ` or **${portfolio.socials.phone}**` : '';
    return {
      reply: `You can reach **${portfolio.brand.fullName || name}** at **${portfolio.socials.email}**${phoneLine}.\n\n• **Location:** ${portfolio.about.location}\n• **Preferred:** ${portfolio.about.preferredLocations || 'India / Remote'}\n• **GitHub:** \`github.com/GTK18062005\`\n• **LinkedIn:** \`linkedin.com/in/tharun-kumar-gangavarapu\`\n\nYou can also send a message using the **Contact** form below!`,
      source: 'local-kb',
      suggestions: ['Tell me about PTMS microservices', 'What is his MSAF-Net research?'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 7. Resume / CV
  if (/(resume|cv|download)/.test(q)) {
    return {
      reply: `You can grab ${name}'s resume right from the **Download Resume** button in the hero section, or ask me for a tailored summary of his skills, projects, or experience right here!`,
      source: 'local-kb',
      suggestions: ['Summarize his experience', 'What is his tech stack?'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // 8. Admin / Edit
  if (/(admin|dashboard|edit|login|panel|manage)/.test(q)) {
    return {
      reply: `Click the **Shield icon** in the top navigation bar to open **Admin Access**. From there you can live-edit hero copy, projects, skills, experience, accent colors, contact messages, and my chatbot knowledge base.`,
      source: 'local-kb',
      suggestions: ['How is this chatbot built?', 'What projects has Tharun built?'],
      timestamp: new Date().toISOString(),
      fromBackend: false,
    };
  }

  // Default helpful fallback — mark as unanswered so Admin can review & train AI
  return {
    reply: `That detail isn't currently listed in my knowledge base. I've saved your question for **${name}** so he can review and add an answer. Feel free to reach out directly via the **Contact** form below!`,
    source: 'kb',
    unanswered: true,
    suggestions: portfolio.chatbot.quickPrompts.slice(0, 3),
    timestamp: new Date().toISOString(),
    fromBackend: false,
  };
}

