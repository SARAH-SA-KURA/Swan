const API_URL = import.meta.env.VITE_API_URL || '/api';

function getToken() {
  return localStorage.getItem('authToken');
}

async function apiFetch(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Auth
export const authAPI = {
  register: (body) => apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => apiFetch('/auth/me'),
  updateSettings: (settings) => apiFetch('/auth/settings', { method: 'PUT', body: JSON.stringify(settings) }),
  connectPartner: (code) => apiFetch('/auth/connect-partner', { method: 'POST', body: JSON.stringify({ partnerCode: code }) }),
};

// App data
export const dataAPI = {
  getAll: () => apiFetch('/data'),
  update: (fields) => apiFetch('/data', { method: 'PUT', body: JSON.stringify(fields) }),
  updateField: (field, value) => apiFetch(`/data/${field}`, { method: 'PUT', body: JSON.stringify({ value }) }),
};

// Social
export const socialAPI = {
  getPartner: () => apiFetch('/social/partner'),
  getMessages: () => apiFetch('/social/messages'),
  sendMessage: (text, category) => apiFetch('/social/messages', { method: 'POST', body: JSON.stringify({ text, category }) }),
};

// OpenAI proxy
export const proxyAPI = {
  openai: (messages, model, temperature) =>
    apiFetch('/proxy/openai', { method: 'POST', body: JSON.stringify({ messages, model, temperature }) }),
};
