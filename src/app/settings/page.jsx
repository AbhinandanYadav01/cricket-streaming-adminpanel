"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { request } from "@/lib/api";

const tabs = ["API Keys"];

export default function SettingsPage() {
  const router = useRouter();
  const { isAuthenticated, token } = useAdminAuth();
  const [activeTab] = useState("API Keys");
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    async function loadSettings() {
      if (!isAuthenticated) {
        return;
      }
      try {
        const data = await request("/api/admin/settings", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        setForm(data.settings);
      } catch (requestError) {
        setError(requestError.message);
      }
    }

    loadSettings();
  }, [isAuthenticated, token]);

  if (!isAuthenticated) {
    return null;
  }

  function updateField(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function handleSave(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    try {
      const data = await request("/api/admin/settings", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      setForm(data.settings);
      setMessage("API settings saved successfully.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (!form) {
    return (
      <AdminShell>
        <p style={{ color: "#6b7280" }}>Loading settings...</p>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div style={settingsWrapStyle}>
        <header style={heroStyle}>
          <div>
            <p style={eyebrowStyle}>System Settings</p>
            <h1 style={{ margin: "10px 0 0", fontSize: 52 }}>System Settings</h1>
            <p style={{ color: "#475569", maxWidth: 760 }}>
              Manage API keys, provider configuration, and backend connection settings.
            </p>
          </div>
          <Link href="/" style={linkButtonStyle}>
            Back to Dashboard
          </Link>
        </header>

        <div style={tabsWrapStyle}>
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              style={tab === activeTab ? activeTabStyle : tabStyle}
            >
              {tab}
            </button>
          ))}
        </div>

      <section style={panelStyle}>
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 34 }}>API Configuration</h2>
          <p style={{ color: "#475569", marginTop: 10 }}>
            Manage your API keys and external service connections.
          </p>
        </div>

          {message ? <p style={successStyle}>{message}</p> : null}
          {error ? <p style={errorStyle}>{error}</p> : null}

          <form onSubmit={handleSave} style={{ display: "grid", gap: 18 }}>
            <div style={rowStyle}>
              <div>
                <label style={labelStyle}>AI Primary Provider</label>
                <select
                  value={form.aiPrimaryProvider}
                  onChange={(event) => updateField("aiPrimaryProvider", event.target.value)}
                  style={fieldStyle}
                >
                  <option value="Groq">Groq</option>
                  <option value="OpenRouter">OpenRouter</option>
                </select>
                <p style={hintStyle}>Used for normal AI requests.</p>
              </div>
              <div>
                <label style={labelStyle}>AI Secondary Provider</label>
                <select
                  value={form.aiSecondaryProvider}
                  onChange={(event) => updateField("aiSecondaryProvider", event.target.value)}
                  style={fieldStyle}
                >
                  <option value="OpenRouter">OpenRouter</option>
                  <option value="Groq">Groq</option>
                </select>
                <p style={hintStyle}>Used only when primary fails.</p>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Backend API Base URL</label>
              <input
                value={form.backendApiBaseUrl || ""}
                onChange={(event) => updateField("backendApiBaseUrl", event.target.value)}
                style={fieldStyle}
              />
              <p style={hintStyle}>Default: http://localhost:3001</p>
            </div>

            <div>
              <label style={labelStyle}>Backend Admin API Key</label>
              <input
                value={form.backendApiKey || ""}
                onChange={(event) => updateField("backendApiKey", event.target.value)}
                style={fieldStyle}
              />
              <p style={hintStyle}>Optional shared key sent with admin requests.</p>
            </div>

            <div>
              <label style={labelStyle}>Google Maps API Key</label>
              <input
                value={form.googleMapsApiKey || ""}
                onChange={(event) => updateField("googleMapsApiKey", event.target.value)}
                style={fieldStyle}
              />
            </div>

            <div style={rowStyle}>
              <div>
                <label style={labelStyle}>Google Client ID</label>
                <input
                  value={form.googleClientId || ""}
                  onChange={(event) => updateField("googleClientId", event.target.value)}
                  style={fieldStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Google Client Secret</label>
                <input
                  value={form.googleClientSecret || ""}
                  onChange={(event) => updateField("googleClientSecret", event.target.value)}
                  style={fieldStyle}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>OpenRouter Base URL</label>
              <input
                value={form.openRouterBaseUrl || ""}
                onChange={(event) => updateField("openRouterBaseUrl", event.target.value)}
                style={fieldStyle}
              />
              <p style={hintStyle}>Default: https://openrouter.ai/api/v1</p>
            </div>

            <div>
              <label style={labelStyle}>OpenRouter API Key</label>
              <input
                value={form.openRouterApiKey || ""}
                onChange={(event) => updateField("openRouterApiKey", event.target.value)}
                style={fieldStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Model Name</label>
              <input
                value={form.openRouterModel || ""}
                onChange={(event) => updateField("openRouterModel", event.target.value)}
                style={fieldStyle}
              />
              <p style={hintStyle}>Use the exact model ID from your OpenRouter dashboard.</p>
            </div>

            <div>
              <label style={labelStyle}>Groq Base URL</label>
              <input
                value={form.groqBaseUrl || ""}
                onChange={(event) => updateField("groqBaseUrl", event.target.value)}
                style={fieldStyle}
              />
              <p style={hintStyle}>Default: https://api.groq.com/openai/v1</p>
            </div>

            <div>
              <label style={labelStyle}>Groq API Key</label>
              <input
                value={form.groqApiKey || ""}
                onChange={(event) => updateField("groqApiKey", event.target.value)}
                style={fieldStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>Groq Model</label>
              <input
                value={form.groqModel || ""}
                onChange={(event) => updateField("groqModel", event.target.value)}
                style={fieldStyle}
              />
              <p style={hintStyle}>Use the exact model ID from your Groq dashboard.</p>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" style={saveButtonStyle}>
                Save Changes
              </button>
            </div>
          </form>
        </section>
      </div>
    </AdminShell>
  );
}

const settingsWrapStyle = {
  background: "#f5f7fb",
  padding: 24,
  borderRadius: 28,
  border: "1px solid rgba(15,23,42,0.08)",
  color: "#0f172a",
  boxShadow: "0 24px 60px rgba(0,0,0,0.25)",
};

const heroStyle = {
  padding: 24,
  borderRadius: 20,
  border: "1px solid #e5e7eb",
  background: "#ffffff",
  boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
  marginBottom: 16,
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 24,
};

const panelStyle = {
  padding: 24,
  borderRadius: 16,
  border: "1px solid #e5e7eb",
  background: "#ffffff",
  boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
};

const eyebrowStyle = {
  margin: 0,
  fontSize: 12,
  letterSpacing: "0.22em",
  textTransform: "uppercase",
  color: "#64748b",
};

const tabsWrapStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
  gap: 10,
  marginBottom: 16,
  background: "#ffffff",
  padding: 8,
  borderRadius: 12,
  border: "1px solid #e5e7eb",
};

const tabStyle = {
  minHeight: 40,
  borderRadius: 10,
  border: "1px solid transparent",
  background: "transparent",
  color: "#475569",
};

const activeTabStyle = {
  ...tabStyle,
  background: "#f1f5f9",
  color: "#0f172a",
  fontWeight: 700,
};

const rowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 18,
};

const labelStyle = {
  display: "block",
  marginBottom: 10,
  fontSize: 14,
  color: "#0f172a",
  fontWeight: 700,
};

const fieldStyle = {
  width: "100%",
  minHeight: 44,
  padding: "0 12px",
  borderRadius: 8,
  border: "1px solid #e2e8f0",
  background: "#ffffff",
  color: "#0f172a",
};

const hintStyle = {
  margin: "8px 0 0",
  color: "#6b7280",
  fontSize: 13,
};

const saveButtonStyle = {
  minHeight: 44,
  padding: "0 20px",
  borderRadius: 8,
  border: "1px solid #0f172a",
  background: "#0f172a",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const successStyle = {
  margin: "0 0 18px",
  padding: "10px 12px",
  borderRadius: 10,
  background: "#ecfdf3",
  color: "#047857",
  border: "1px solid #bbf7d0",
};

const errorStyle = {
  margin: "0 0 18px",
  padding: "10px 12px",
  borderRadius: 10,
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
};

const linkButtonStyle = {
  minHeight: 40,
  padding: "8px 14px",
  borderRadius: 8,
  background: "#f1f5f9",
  border: "1px solid #e2e8f0",
  color: "#0f172a",
};
