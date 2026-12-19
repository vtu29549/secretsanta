import { apiBaseUrl } from './amplify.js';

async function request(path, { method = 'GET', token, body } = {}) {
  if (!apiBaseUrl) {
    throw new Error('API is not configured. Set VITE_API_BASE_URL in your .env.local (see README).');
  }
  const res = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.message || data?.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  createGroup: (token, payload) => request('/groups', { method: 'POST', token, body: payload }),
  listGroups: (token) => request('/groups', { token }),
  getGroup: (token, groupId) => request(`/groups/${groupId}`, { token }),
  joinGroup: (token, payload) => request('/groups/join', { method: 'POST', token, body: payload }),
  addParticipant: (token, groupId, payload) => request(`/groups/${groupId}/participants`, { method: 'POST', token, body: payload }),
  removeParticipant: (token, groupId, participantId) => request(`/groups/${groupId}/participants/${participantId}`, { method: 'DELETE', token }),
  withdrawParticipant: (token, groupId, participantId) => request(`/groups/${groupId}/participants/${participantId}/withdraw`, { method: 'POST', token }),
  addRestriction: (token, groupId, payload) => request(`/groups/${groupId}/restrictions`, { method: 'POST', token, body: payload }),
  removeRestriction: (token, groupId, restrictionId) => request(`/groups/${groupId}/restrictions/${restrictionId}`, { method: 'DELETE', token }),
  saveWishlist: (token, groupId, payload) => request(`/groups/${groupId}/wishlist`, { method: 'PUT', token, body: payload }),
  runDraw: (token, groupId) => request(`/groups/${groupId}/draw`, { method: 'POST', token }),
  getMyAssignment: (token, groupId) => request(`/groups/${groupId}/my-assignment`, { token })
};
