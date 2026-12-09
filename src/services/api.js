const TOKEN_KEY = "atswa_session_token";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage can be blocked in embedded frames; the cookie remains a fallback */
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (options.body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, {
    credentials: "same-origin",
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = new Error(payload?.error || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }

  return payload;
}

export const api = {
  me: () => request("/auth/me"),
  login: async (identifier, password) => {
    const data = await request("/auth/login", { method: "POST", body: { identifier, password } });
    setToken(data.token);
    return data;
  },
  signup: async (payload) => {
    const data = await request("/auth/signup", { method: "POST", body: payload });
    setToken(data.token);
    return data;
  },
  logout: async () => {
    try {
      await request("/auth/logout", { method: "POST" });
    } finally {
      setToken("");
    }
  },
  requestPasswordReset: (email) =>
    request("/auth/forgot-password", { method: "POST", body: { email } }),
  checkResetToken: (token) => request(`/auth/reset-password/${encodeURIComponent(token)}`),
  resetPassword: (token, password) =>
    request("/auth/reset-password", { method: "POST", body: { token, password } }),

  onboarding: () => request("/onboarding"),
  saveOnboarding: (payload) => request("/onboarding", { method: "POST", body: payload }),

  dashboard: () => request("/dashboard"),
  subjects: () => request("/subjects"),
  subject: (code) => request(`/subjects/${code}`),
  topic: (id) => request(`/topics/${id}`),

  assessments: (kind) => request(`/assessments${kind ? `?kind=${kind}` : ""}`),
  startAttempt: (assessmentId) =>
    request("/attempts", { method: "POST", body: { assessmentId } }),
  startPractice: (mode, count) =>
    request("/practice", { method: "POST", body: { mode, count } }),
  attempt: (id) => request(`/attempts/${id}`),
  saveAttempt: (id, payload) =>
    request(`/attempts/${id}`, { method: "PATCH", body: payload }),
  submitAttempt: (id, answers) =>
    request(`/attempts/${id}/submit`, { method: "POST", body: { answers } }),
  reportQuestion: (id, reason) =>
    request(`/questions/${id}/report`, { method: "POST", body: { reason } }),

  results: () => request("/results"),
  result: (id) => request(`/results/${id}`),

  flashcards: (subject) => request(`/flashcards${subject ? `?subject=${subject}` : ""}`),
  reviewFlashcard: (id, known) =>
    request(`/flashcards/${id}/review`, { method: "POST", body: { known } }),

  materials: () => request("/materials"),
  notifications: () => request("/notifications"),
  markNotificationsRead: (id) =>
    request("/notifications/read", { method: "POST", body: id ? { id } : {} }),
  profile: () => request("/profile"),
  updateProfile: (payload) => request("/profile", { method: "PATCH", body: payload }),
  changePassword: (payload) =>
    request("/profile/password", { method: "POST", body: payload }),
};
