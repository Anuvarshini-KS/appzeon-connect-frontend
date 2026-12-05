const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

let token = null;

export function setToken(value) {
  token = value || null;
}

function activeToken() {
  if (token) return token;
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("token");
    if (saved) {
      token = saved;
      return saved;
    }
  }
  return null;
}

function messageFrom(data) {
  if (!data) return "Request failed";
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) return data.detail.map((item) => item.msg).filter(Boolean).join(" ");
  if (Array.isArray(data.errors)) return data.errors.map((item) => item.msg).filter(Boolean).join(" ");
  return "Request failed";
}

export async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  const authToken = activeToken();
  const sentAuth = Boolean(authToken);
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("Cannot reach the API. Start the backend on port 8000.");
  }
  if (response.status === 204) return null;
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("The API returned an unexpected response.");
    }
  }
  if (!response.ok) {
    if (response.status === 401 && sentAuth && typeof window !== "undefined") {
      localStorage.removeItem("token");
      setToken(null);
      window.dispatchEvent(new Event("auth:expired"));
    }
    throw new Error(messageFrom(data));
  }
  return data;
}

export function query(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const authApi = {
  login: (body) => request("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) => request("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),
  me: () => request("/api/auth/me"),
};

export const usersApi = {
  list: (params) => request(`/api/users${query(params)}`),
  create: (body) => request("/api/users", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/api/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  save: (id, body) => request(`/api/users/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request(`/api/users/${id}`, { method: "DELETE" }),
  updateProfile: (body) => request("/api/users/me", { method: "PATCH", body: JSON.stringify(body) }),
  saveProfile: (body) => request("/api/users/me", { method: "PATCH", body: JSON.stringify(body) }),
};

export const projectsApi = {
  list: (params) => request(`/api/projects${query(params)}`),
  get: (id) => request(`/api/projects/${id}`),
  create: (body) => request("/api/projects", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  save: (id, body) => request(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request(`/api/projects/${id}`, { method: "DELETE" }),
};

export const tasksApi = {
  list: (params) => request(`/api/tasks${query(params)}`),
  get: (id) => request(`/api/tasks/${id}`),
  create: (body) => request("/api/tasks", { method: "POST", body: JSON.stringify(body) }),
  update: (id, body) => request(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  save: (id, body) => request(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id) => request(`/api/tasks/${id}`, { method: "DELETE" }),
  updateChecklist: (taskId, itemId, done) =>
    request(`/api/tasks/${taskId}/checklist/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(done === undefined ? {} : { done }),
    }),
};

export const commentsApi = {
  list: (taskId) => request(`/api/comments?task_id=${taskId}`),
  create: (body) => request("/api/comments", { method: "POST", body: JSON.stringify(body) }),
  delete: (id) => request(`/api/comments/${id}`, { method: "DELETE" }),
};

export const activityApi = {
  list: (taskId) => request(`/api/activity?task_id=${taskId}`),
};

export const dashboardApi = {
  get: (params) => request(`/api/dashboard${query(params)}`),
};

export const mentionsApi = {
  suggestions: (q, taskId) => request(`/api/mentions/suggestions${query({ q, task_id: taskId })}`),
};

export const notificationsApi = {
  list: () => request("/api/notifications"),
  unreadCount: () => request("/api/notifications/unread-count"),
  markRead: (id) => request(`/api/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => request("/api/notifications/read-all", { method: "PATCH" }),
};

/** Main API bundle — api.tasks.create / update / save, api.projects.list, etc. */
export const api = {
  auth: authApi,
  users: usersApi,
  projects: projectsApi,
  tasks: tasksApi,
  comments: commentsApi,
  activity: activityApi,
  dashboard: dashboardApi,
  mentions: mentionsApi,
  notifications: notificationsApi,
};
