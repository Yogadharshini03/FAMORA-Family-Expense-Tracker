// Production: set VITE_API_URL in Vercel (e.g. https://famora-backend.onrender.com/api)
// Local dev: falls back to '/api' which Vite proxies to the local Spring Boot server.
const RAW_BASE_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  '/api';
export const BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');
export const API_ORIGIN = BASE_URL.endsWith('/api')
  ? BASE_URL.slice(0, -4)
  : BASE_URL;

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/')) return `${API_ORIGIN}${path}`;
  return `${API_ORIGIN}/${path}`;
}

export function getToken() {
  return localStorage.getItem('famora_token') || sessionStorage.getItem('famora_token');
}

export function setToken(token, remember = true) {
  localStorage.removeItem('famora_token');
  sessionStorage.removeItem('famora_token');
  if (token) {
    (remember ? localStorage : sessionStorage).setItem('famora_token', token);
  }
}

export function clearToken() {
  localStorage.removeItem('famora_token');
  sessionStorage.removeItem('famora_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    body: isFormData
      ? options.body
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
  });

  if (options.raw) {
    if (!res.ok) throw new Error('Request failed');
    return res;
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = { message: text }; }
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData }),
  download: async (path, filename) => {
    const res = await request(path, { method: 'GET', raw: true });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  auth: {
    updateProfile: (body) => request('/auth/profile', { method: 'PUT', body }),
    changePassword: (body) => request('/auth/change-password', { method: 'POST', body }),
    deactivate: () => request('/auth/account', { method: 'DELETE' }),
  },
  family: {
    overview: () => request('/family', { method: 'GET' }),
    updateSettings: (body) => request('/family', { method: 'PUT', body }),
    addMember: (body) => request('/family/members', { method: 'POST', body }),
    updateRole: (id, role) => request(`/family/members/${id}/role`, { method: 'PATCH', body: { role } }),
    removeMember: (id) => request(`/family/members/${id}`, { method: 'DELETE' }),
    invite: (body) => request('/family/invitations', { method: 'POST', body }),
    acceptInvite: (token) => request('/family/invitations/accept', { method: 'POST', body: { token } }),
  },
  savings: {
    list: () => request('/savings-goals', { method: 'GET' }),
    create: (body) => request('/savings-goals', { method: 'POST', body }),
    contribute: (id, body) => request(`/savings-goals/${id}/contribute`, { method: 'POST', body }),
    remove: (id) => request(`/savings-goals/${id}`, { method: 'DELETE' }),
  },
  loans: {
    list: () => request('/loans', { method: 'GET' }),
    create: (body) => request('/loans', { method: 'POST', body }),
    payEmi: (id, body) => request(`/loans/${id}/pay`, { method: 'POST', body }),
    remove: (id) => request(`/loans/${id}`, { method: 'DELETE' }),
  },
  bills: {
    list: () => request('/bills', { method: 'GET' }),
    create: (body) => request('/bills', { method: 'POST', body }),
    markPaid: (id) => request(`/bills/${id}/pay`, { method: 'POST' }),
    remove: (id) => request(`/bills/${id}`, { method: 'DELETE' }),
    subscriptions: () => request('/subscriptions', { method: 'GET' }),
    createSub: (body) => request('/subscriptions', { method: 'POST', body }),
    toggleSub: (id) => request(`/subscriptions/${id}/toggle`, { method: 'PATCH' }),
    removeSub: (id) => request(`/subscriptions/${id}`, { method: 'DELETE' }),
  },
  reports: {
    get: (period = 'MONTHLY') => request(`/reports?period=${period}`, { method: 'GET' }),
  },
  calendar: {
    events: (year, month) => request(`/calendar?year=${year}&month=${month}`, { method: 'GET' }),
  },
  notifications: {
    list: () => request('/notifications', { method: 'GET' }),
    markRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllRead: () => request('/notifications/read-all', { method: 'POST' }),
  },
};
