"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { request } from "@/lib/api";

const STORAGE_KEY = "cricwave_admin_auth";
const AdminAuthContext = createContext(null);

function getStoredValue() {
  if (typeof window === "undefined") {
    return { token: "", user: null };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { token: "", user: null };
  } catch {
    return { token: "", user: null };
  }
}

export function AdminAuthProvider({ children }) {
  const stored = getStoredValue();
  const [token, setToken] = useState(stored.token || "");
  const [user, setUser] = useState(stored.user || null);

  function setSession(nextToken, nextUser) {
    setToken(nextToken || "");
    setUser(nextUser || null);

    if (typeof window !== "undefined") {
      if (nextToken && nextUser) {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ token: nextToken, user: nextUser }),
        );
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    }
  }

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user?.role === "ADMIN"),
      async login(email, password) {
        const data = await request("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });

        if (data.user?.role !== "ADMIN") {
          throw new Error("Admin access required");
        }

        setSession(data.accessToken, data.user);
      },
      async logout() {
        try {
          await request("/api/auth/logout", { method: "POST" });
        } catch {
          // ignore logout cleanup failure
        }
        setSession("", null);
      },
    }),
    [token, user],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }

  return context;
}
