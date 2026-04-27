"use client";

function normalizeBaseUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  return trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
}

let API_BASE_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
let FRONTEND_BASE_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_FRONTEND_BASE_URL);

if (typeof window !== "undefined") {
  const { hostname, origin } = window.location;

  if (!FRONTEND_BASE_URL) {
    FRONTEND_BASE_URL = hostname === "localhost" ? "http://localhost:5173" : origin;
  }
}

export { API_BASE_URL };
export { FRONTEND_BASE_URL };

export function buildPublicMatchUrl(slug = "") {
  const safeSlug = String(slug || "").trim();
  return safeSlug ? `${FRONTEND_BASE_URL}/match/${safeSlug}` : FRONTEND_BASE_URL;
}

const STORAGE_KEY = "cricwave_admin_auth";

function getStoredToken() {
  if (typeof window === "undefined") {
    return "";
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.token || "";
  } catch {
    return "";
  }
}

function setStoredSession(token, user) {
  if (typeof window === "undefined") {
    return;
  }
  if (token && user) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

export async function request(path, options = {}) {
  const storedToken = getStoredToken();
  const controller = new AbortController();
  const { timeoutMs: timeoutMsRaw, headers: headersRaw, ...fetchOptions } = options;
  const timeoutMs = Number(timeoutMsRaw) || 15000;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers = {
    "Content-Type": "application/json",
    ...(headersRaw || {}),
  };
  if (storedToken) {
    headers.Authorization = `Bearer ${storedToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      headers,
      signal: controller.signal,
      ...fetchOptions,
    });
  } catch (error) {
    const hint =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:4000";
    const friendly = new Error(
      `Failed to reach backend. Ensure the backend is running (expected at ${hint}).`,
    );
    friendly.cause = error;
    throw friendly;
  } finally {
    clearTimeout(timeout);
  }

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    try {
      const refreshResponse = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });
      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json().catch(() => ({}));
        if (refreshData.accessToken && refreshData.user) {
          setStoredSession(refreshData.accessToken, refreshData.user);
          const retryHeaders = {
            ...headers,
            Authorization: `Bearer ${refreshData.accessToken}`,
          };
          const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
            credentials: "include",
            headers: retryHeaders,
            ...options,
          });
          const retryData = await retryResponse.json().catch(() => ({}));
          if (!retryResponse.ok) {
            const error = new Error(retryData.message || "Request failed");
            error.status = retryResponse.status;
            throw error;
          }
          return retryData;
        }
      }
    } catch {
      // fall through to error below
    }
  }

  if (!response.ok) {
    const error = new Error(data.message || "Request failed");
    error.status = response.status;
    throw error;
  }

  return data;
}
