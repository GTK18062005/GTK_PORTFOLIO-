/**
 * Unified Database REST API client for the Spring Boot + Supabase PostgreSQL backend.
 * - Uses `cache: 'no-store'` on GETs so hard refreshes ALWAYS fetch the latest DB rows.
 * - Attaches `Authorization: Bearer <token>` on Admin mutating endpoints.
 * - Retries GET requests once on timeout to ride out Render free-tier cold starts.
 */

const TOKEN_STORAGE_KEY = 'tharun_admin_bearer_token_v1';

export function getAuthToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    else sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function buildUrl(apiBaseUrl, path) {
  const base = (apiBaseUrl || '').replace(/\/$/, '');
  return base ? `${base}${path}` : path;
}

async function request(apiBaseUrl, path, { method = 'GET', body, auth = false, timeoutMs = 20000, retries = 0 } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = getAuthToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(buildUrl(apiBaseUrl, path), {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        cache: method === 'GET' ? 'no-store' : 'default',
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (res.status === 204) return { ok: true, status: 204, data: null };
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok) {
        return {
          ok: false,
          status: res.status,
          data,
          error: data?.message || data?.error || `Request failed (HTTP ${res.status})`,
        };
      }
      return { ok: true, status: res.status, data };
    } catch (err) {
      clearTimeout(timer);
      if (attempt < retries) continue;
      return {
        ok: false,
        status: 0,
        data: null,
        error: err?.name === 'AbortError' ? 'Server timed out (waking up — please retry).' : 'Network / CORS error reaching database API.',
      };
    }
  }
  return { ok: false, status: 0, data: null, error: 'Request failed.' };
}

// ─── Auth (Supabase admin_users with BCrypt + HMAC token) ──────────────────
export const apiLogin = (base, username, password) =>
  request(base, '/api/auth/login', { method: 'POST', body: { username, password }, timeoutMs: 25000 });

export const apiVerifyMe = (base) =>
  request(base, '/api/auth/me', { auth: true, timeoutMs: 12000 });

export const apiUpdateCredentials = (base, currentPassword, username, newPassword) =>
  request(base, '/api/auth/credentials', {
    method: 'PUT',
    body: { currentPassword, username, newPassword },
    auth: true,
  });

// ─── Full Portfolio & Reset ─────────────────────────────────────────────────
export const apiGetPortfolio = (base) =>
  request(base, '/api/portfolio', { timeoutMs: 25000, retries: 1 });

export const apiReplacePortfolio = (base, portfolioData) =>
  request(base, '/api/portfolio', { method: 'PUT', body: portfolioData, auth: true, timeoutMs: 25000 });

export const apiResetPortfolio = (base) =>
  request(base, '/api/portfolio/reset', { method: 'POST', auth: true, timeoutMs: 25000 });

// ─── Profile / Hero / About / Stats / Socials / Chatbot ────────────────────
export const apiUpdateProfile = (base, sectionPayload) =>
  request(base, '/api/profile', { method: 'PUT', body: sectionPayload, auth: true });

// ─── Projects (Server Pagination, Search, Filter + CRUD) ───────────────────
export const apiGetProjectsPage = (base, { category = '', search = '', page = 0, size = 6 } = {}) => {
  const qs = new URLSearchParams({
    category: category === 'All' ? '' : category,
    search,
    page: String(page),
    size: String(size),
  });
  return request(base, `/api/projects?${qs.toString()}`, { timeoutMs: 20000, retries: 1 });
};

export const apiCreateProject = (base, project) =>
  request(base, '/api/projects', { method: 'POST', body: project, auth: true });

export const apiUpdateProject = (base, id, project) =>
  request(base, `/api/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: project, auth: true });

export const apiDeleteProject = (base, id) =>
  request(base, `/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

// ─── Additional Projects CRUD ──────────────────────────────────────────────
export const apiCreateAdditionalProject = (base, item) =>
  request(base, '/api/additional-projects', { method: 'POST', body: item, auth: true });

export const apiUpdateAdditionalProject = (base, id, item) =>
  request(base, `/api/additional-projects/${encodeURIComponent(id)}`, { method: 'PUT', body: item, auth: true });

export const apiDeleteAdditionalProject = (base, id) =>
  request(base, `/api/additional-projects/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

// ─── Skills CRUD ───────────────────────────────────────────────────────────
export const apiCreateSkill = (base, skill) =>
  request(base, '/api/skills', { method: 'POST', body: skill, auth: true });

export const apiUpdateSkill = (base, id, skill) =>
  request(base, `/api/skills/${encodeURIComponent(id)}`, { method: 'PUT', body: skill, auth: true });

export const apiDeleteSkill = (base, id) =>
  request(base, `/api/skills/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

// ─── Experience CRUD ───────────────────────────────────────────────────────
export const apiCreateExperience = (base, exp) =>
  request(base, '/api/experience', { method: 'POST', body: exp, auth: true });

export const apiUpdateExperience = (base, id, exp) =>
  request(base, `/api/experience/${encodeURIComponent(id)}`, { method: 'PUT', body: exp, auth: true });

export const apiDeleteExperience = (base, id) =>
  request(base, `/api/experience/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

// ─── Achievements CRUD ─────────────────────────────────────────────────────
export const apiCreateAchievement = (base, ach) =>
  request(base, '/api/achievements', { method: 'POST', body: ach, auth: true });

export const apiUpdateAchievement = (base, id, ach) =>
  request(base, `/api/achievements/${encodeURIComponent(id)}`, { method: 'PUT', body: ach, auth: true });

export const apiDeleteAchievement = (base, id) =>
  request(base, `/api/achievements/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

// ─── Certifications CRUD ───────────────────────────────────────────────────
export const apiCreateCertification = (base, cert) =>
  request(base, '/api/certifications', { method: 'POST', body: cert, auth: true });

export const apiUpdateCertification = (base, id, cert) =>
  request(base, `/api/certifications/${encodeURIComponent(id)}`, { method: 'PUT', body: cert, auth: true });

export const apiDeleteCertification = (base, id) =>
  request(base, `/api/certifications/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

// ─── Contact Messages (Public Submit + Paginated Admin Inbox) ──────────────
export const apiSubmitContact = (base, payload) =>
  request(base, '/api/contact', { method: 'POST', body: payload });

export const apiGetMessagesPage = (base, page = 0, size = 10) =>
  request(base, `/api/messages?page=${page}&size=${size}`, { auth: true });

export const apiMarkMessageRead = (base, id, read) =>
  request(base, `/api/messages/${encodeURIComponent(id)}/read`, { method: 'PATCH', body: { read }, auth: true });

export const apiDeleteMessage = (base, id) =>
  request(base, `/api/messages/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

// ─── Protected RAG / Chat Admin Utilities ──────────────────────────────────
export const apiClearChatHistory = (base) =>
  request(base, '/api/chat/history', { method: 'DELETE', auth: true });

export const apiReindexRag = (base) =>
  request(base, '/api/chat/rag/reindex', { method: 'POST', auth: true, timeoutMs: 60000 });

export const apiTestMail = (base, to = '') =>
  request(base, '/api/chat/mail/test', {
    method: 'POST',
    body: to ? { to } : {},
    auth: true,
    timeoutMs: 25000,
  });

export const apiResolveUnanswered = (base, id, payload) =>
  request(base, `/api/chat/unanswered/${encodeURIComponent(id)}/resolve`, { method: 'POST', body: payload, auth: true });

export const apiDeleteUnanswered = (base, id) =>
  request(base, `/api/chat/unanswered/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true });

