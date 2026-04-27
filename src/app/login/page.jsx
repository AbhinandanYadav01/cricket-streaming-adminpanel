"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminAuth } from "@/components/AdminAuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useAdminAuth();
  const [email, setEmail] = useState("admin@cricwave.com");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/");
    }
  }, [isAuthenticated, router]);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      await login(email, password);
      router.replace("/");
    } catch (requestError) {
      setError(
        requestError.message === "Failed to fetch"
          ? "Backend API is not running on http://localhost:3001. Start the backend first, then try again."
          : requestError.message,
      );
    } finally {
      setLoading(false);
    }
  }

  if (isAuthenticated) {
    return null;
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div
        style={{
          width: "100%",
          maxWidth: 520,
          padding: 28,
          borderRadius: 28,
          border: "1px solid rgba(255,255,255,0.08)",
          background: "rgba(15,22,33,0.96)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.3)",
        }}
      >
        <h1 style={{ marginTop: 0, fontSize: 40 }}>Admin Login</h1>
        <p style={{ color: "#c0cee2", lineHeight: 1.7 }}>
          Sign in with your admin account to manage matches and iframe streams.
        </p>

        {error ? (
          <p
            style={{
              padding: "12px 14px",
              borderRadius: 14,
              background: "rgba(255,76,76,0.12)",
              color: "#ffc8c8",
            }}
          >
            {error}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14, marginTop: 18 }}>
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            style={inputStyle}
          />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            style={inputStyle}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              minHeight: 48,
              border: 0,
              borderRadius: 14,
              background: "linear-gradient(135deg, #23a7ff, #6f59ff)",
              color: "#fff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}

const inputStyle = {
  minHeight: 48,
  borderRadius: 14,
  border: "1px solid rgba(255,255,255,0.08)",
  background: "rgba(255,255,255,0.04)",
  color: "#fff",
  padding: "0 14px",
};
