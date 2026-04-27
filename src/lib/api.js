"use client";

let API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "";
let FRONTEND_BASE_URL = process.env.NEXT_PUBLIC_FRONTEND_BASE_URL || "";

if (typeof window !== "undefined") {
  const { protocol, hostname, port, origin } = window.location;

  if (!API_BASE_URL) {
    if (port === "4000") {
      API_BASE_URL = origin;
    } else if (port === "3001") {
      API_BASE_URL = `${protocol}//${hostname}:4000`;
    }
  }

  if (!FRONTEND_BASE_URL) {
    FRONTEND_BASE_URL =
      port === "3001" || port === "4000"
        ? "http://localhost:5173"
        : origin;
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
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  if (storedToken) {
    headers.Authorization = `Bearer ${storedToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      credentials: "include",
      headers,
      ...options,
    });
  } catch (error) {
    const friendly = new Error(
      `Failed to reach backend. Ensure the backend is running on http://localhost:3001.`,
    );
    friendly.cause = error;
    throw friendly;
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
