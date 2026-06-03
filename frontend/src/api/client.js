/** FEMS - HTTP client, error formatting, and per-service API helpers */

import { API } from './config';

/** Turn API error payloads into a readable message */
export function formatApiError(data, statusText = '') {
  if (!data) return statusText || 'Request failed';
  if (typeof data === 'string') return data;
  if (data.error) return data.error;
  if (data.message) return data.message;
  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.msg || e.message || `${e.path}: invalid`).join(' ');
  }
  return statusText || 'Request failed';
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request(url, options = {}, token) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiError(
      'Cannot reach the API server. Start backend with: npm run start:all (user service on port 3002).',
      0
    );
  }
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg = formatApiError(data, res.statusText);
    throw new ApiError(msg, res.status, data);
  }
  return data;
}

export const authApi = {
  login: (body) =>
    request(`${API.auth}/api/auth/login`, { method: 'POST', body: JSON.stringify(body) }),
  logout: (refreshToken) =>
    request(`${API.auth}/api/auth/logout`, {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }),
};

function qs(params) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const userApi = {
  register: (body) =>
    request(`${API.user}/api/users/register`, { method: 'POST', body: JSON.stringify(body) }),
  verifyOtp: (body) =>
    request(`${API.user}/api/users/verify-otp`, { method: 'POST', body: JSON.stringify(body) }),
  resendOtp: (email) =>
    request(`${API.user}/api/users/resend-otp`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  registerInspector: (body, token) =>
    request(`${API.user}/api/users/inspectors`, {
      method: 'POST',
      body: JSON.stringify(body),
    }, token),
  listUsers: (token, params) =>
    request(`${API.user}/api/users${qs(params)}`, {}, token),
  activityLogs: (token, params) =>
    request(`${API.user}/api/activity-logs${qs(params)}`, {}, token),
  profile: (token) => request(`${API.user}/api/users/profile`, {}, token),
  updateProfile: (body, token) =>
    request(`${API.user}/api/users/profile`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }, token),
  changePassword: (body, token) =>
    request(`${API.user}/api/users/change-password`, {
      method: 'POST',
      body: JSON.stringify(body),
    }, token),
  forgotPassword: (email) =>
    request(`${API.user}/api/users/forgot-password`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (body) =>
    request(`${API.user}/api/users/reset-password`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
};

export const extinguisherApi = {
  list: (token, params) =>
    request(`${API.extinguisher}/api/extinguishers${qs(params)}`, {}, token),
  get: (id, token) => request(`${API.extinguisher}/api/extinguishers/${id}`, {}, token),
  create: (body, token) =>
    request(`${API.extinguisher}/api/extinguishers`, {
      method: 'POST',
      body: JSON.stringify(body),
    }, token),
  update: (id, body, token) =>
    request(`${API.extinguisher}/api/extinguishers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }, token),
  remove: (id, token) =>
    request(`${API.extinguisher}/api/extinguishers/${id}`, { method: 'DELETE' }, token),
};

export const inspectionApi = {
  list: (token, params = {}) =>
    request(`${API.inspection}/api/inspections${qs(params)}`, {}, token),
  create: (body, token) =>
    request(`${API.inspection}/api/inspections`, {
      method: 'POST',
      body: JSON.stringify(body),
    }, token),
  assign: (id, inspectorId, token) =>
    request(`${API.inspection}/api/inspections/${id}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ inspectorId }),
    }, token),
  start: (id, token) =>
    request(`${API.inspection}/api/inspections/${id}/start`, { method: 'PATCH' }, token),
  complete: (id, body, token) =>
    request(`${API.inspection}/api/inspections/${id}/complete`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }, token),
};

export const maintenanceApi = {
  list: (token, params = {}) =>
    request(`${API.inspection}/api/maintenance${qs(params)}`, {}, token),
  create: (body, token) =>
    request(`${API.inspection}/api/maintenance`, {
      method: 'POST',
      body: JSON.stringify(body),
    }, token),
};

export const reportingApi = {
  dashboard: (token) => request(`${API.reporting}/api/reports/dashboard`, {}, token),
  mySummary: (token) => request(`${API.reporting}/api/reports/my-summary`, {}, token),
  inventory: (token, period) => {
    const q = period ? `?period=${period}` : '';
    return request(`${API.reporting}/api/reports/inventory${q}`, {}, token);
  },
  inspections: (token) => request(`${API.reporting}/api/reports/inspections`, {}, token),
  compliance: (token) => request(`${API.reporting}/api/reports/compliance`, {}, token),
  maintenance: (token) => request(`${API.reporting}/api/reports/maintenance`, {}, token),
  exportUrl: (type, format, token, period) => {
    const params = new URLSearchParams({ format });
    if (period) params.set('period', period);
    return `${API.reporting}/api/reports/export/${type}?${params}`;
  },
};

export const notificationApi = {
  list: (token, unreadOnly) => {
    const q = unreadOnly ? '?unread=true' : '';
    return request(`${API.notification}/api/notifications${q}`, {}, token);
  },
  markRead: (id, token) =>
    request(`${API.notification}/api/notifications/${id}/read`, { method: 'PATCH' }, token),
};

export async function downloadReport(type, format, token, period) {
  const url = reportingApi.exportUrl(type, format, token, period);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new ApiError('Export failed', res.status);
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${type}-report.${format}`;
  a.click();
  URL.revokeObjectURL(a.href);
}
