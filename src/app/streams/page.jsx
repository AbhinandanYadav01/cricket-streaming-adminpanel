"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { buildPublicMatchUrl, request } from "@/lib/api";

const initialForm = {
  matchId: "",
  url: "",
  priority: 1,
};

export default function StreamsPage() {
  const router = useRouter();
  const { isAuthenticated, token } = useAdminAuth();
  const [matches, setMatches] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    loadMatches();
  }, [isAuthenticated]);

  async function loadMatches() {
    try {
      setLoading(true);
      const data = await request("/api/admin/matches", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const nextMatches = data.matches || [];
      setMatches(nextMatches);
      if (!form.matchId && nextMatches.length) {
        setForm((current) => ({ ...current, matchId: nextMatches[0].id }));
      }
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  const orderedMatches = useMemo(
    () => [...matches].sort((a, b) => new Date(a.start_time) - new Date(b.start_time)),
    [matches],
  );

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.matchId) {
      setError("Please select a match first.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await request(`/api/admin/match/${form.matchId}/stream`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          url: form.url,
          priority: Number(form.priority || 1),
        }),
      });

      setForm((current) => ({ ...current, url: "", priority: 1 }));
      setMessage("Stream source added.");
      await loadMatches();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable(matchId, url) {
    setError("");
    setMessage("");
    try {
      await request(`/api/admin/match/${matchId}/stream/disable`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url }),
      });
      setMessage("Stream disabled.");
      await loadMatches();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <AdminShell>
      <header style={heroStyle}>
        <div>
          <p style={eyebrowStyle}>Streams</p>
          <h1 style={{ marginTop: 8, fontSize: 44 }}>Stream Sources</h1>
          <p style={{ color: "#64748b", marginTop: 8 }}>
            Add embeddable page URLs or direct `.m3u8` links per match and control priority order here.
          </p>
        </div>
      </header>

      {message ? <p style={successStyle}>{message}</p> : null}
      {error ? <p style={errorStyle}>{error}</p> : null}

      <div style={gridStyle}>
        <section style={panelStyle}>
          <p style={eyebrowStyle}>Add Stream</p>
          <h2 style={titleStyle}>Attach new source</h2>
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
            <select
              value={form.matchId}
              onChange={(event) => setForm((current) => ({ ...current, matchId: event.target.value }))}
              style={fieldStyle}
            >
              <option value="" disabled>
                Select match
              </option>
              {orderedMatches.map((match) => (
                <option key={match.id} value={match.id}>
                  {match.title}
                </option>
              ))}
            </select>
            <input
              type="url"
              value={form.url}
              onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
              placeholder="Stream URL or .m3u8"
              style={fieldStyle}
              required
            />
            <input
              type="number"
              min="1"
              value={form.priority}
              onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
              placeholder="Priority (1 = highest)"
              style={fieldStyle}
            />
            <button type="submit" disabled={saving} style={buttonStyle}>
              {saving ? "Saving..." : "Add Stream"}
            </button>
          </form>
        </section>

        <section style={panelStyle}>
          <p style={eyebrowStyle}>Sources</p>
          <h2 style={titleStyle}>Active streams</h2>
          {loading ? <p style={{ color: "#64748b" }}>Loading streams...</p> : null}
          {!loading ? (
            <div style={tableWrapStyle}>
              <div style={tableHeadStyle}>
                <span>Match</span>
                <span>Priority</span>
                <span>URL</span>
                <span>Action</span>
              </div>
              {orderedMatches.map((match) =>
                (match.streams || []).length ? (
                  match.streams.map((stream) => (
                    <div key={`${match.id}-${stream.id || stream.url || stream.iframe_url}`} style={tableRowStyle}>
                      <span>{match.title}</span>
                      <span>{stream.display_order || "-"}</span>
                      <span style={{ wordBreak: "break-all" }}>{stream.url || stream.iframe_url || "-"}</span>
                      <div style={rowActionsStyle}>
                        <a href={buildPublicMatchUrl(match.slug)} target="_blank" rel="noreferrer" style={inlineViewStyle}>
                          View
                        </a>
                        <Link href="/matches" style={inlineManageStyle}>
                          Match
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDisable(match.id, stream.url || stream.iframe_url)}
                          style={inlineDeleteStyle}
                          disabled={!stream.url && !stream.iframe_url}
                        >
                          Disable
                        </button>
                      </div>
                    </div>
                  ))
                ) : null,
              )}
              {orderedMatches.every((match) => (match.streams || []).length === 0) ? (
                <p style={{ color: "#87a1c7" }}>No streams yet.</p>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>

      <section style={{ ...panelStyle, marginTop: 28 }}>
        <p style={eyebrowStyle}>Recent Matches</p>
        <h2 style={titleStyle}>Quick view and URL check</h2>
        <div style={recentGridStyle}>
          {orderedMatches.slice(0, 6).map((match) => (
            <article key={match.id} style={recentCardStyle}>
              <strong style={{ color: "#0f172a", fontSize: 18 }}>{match.title}</strong>
              <span style={{ color: "#64748b" }}>{match.venue}</span>
              <span style={{ color: "#64748b" }}>
                {match.status} | {match.streams?.length || 0} streams
              </span>
              <div style={rowActionsStyle}>
                <a href={buildPublicMatchUrl(match.slug)} target="_blank" rel="noreferrer" style={inlineViewStyle}>
                  View Match
                </a>
                <Link href="/matches" style={inlineManageStyle}>
                  Edit Match
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}

const heroStyle = {
  padding: 32,
  borderRadius: 20,
  border: "1px solid #e5e7eb",
  background: "#ffffff",
  boxShadow: "0 12px 24px rgba(15,23,42,0.06)",
  marginBottom: 28,
};

const panelStyle = {
  padding: 24,
  borderRadius: 18,
  border: "1px solid #e5e7eb",
  background: "#ffffff",
  boxShadow: "0 12px 24px rgba(15,23,42,0.04)",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(360px,520px) minmax(0,1fr)",
  gap: 28,
};

const eyebrowStyle = {
  margin: 0,
  fontSize: 12,
  letterSpacing: "0.28em",
  textTransform: "uppercase",
  color: "#94a3b8",
};

const titleStyle = {
  marginTop: 10,
  marginBottom: 18,
  fontSize: 28,
};

const fieldStyle = {
  width: "100%",
  minHeight: 48,
  padding: "0 14px",
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  background: "#ffffff",
  color: "#0f172a",
};

const buttonStyle = {
  minHeight: 50,
  border: 0,
  borderRadius: 12,
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const successStyle = {
  padding: "14px 16px",
  borderRadius: 12,
  background: "#ecfdf3",
  color: "#047857",
  border: "1px solid #bbf7d0",
};

const errorStyle = {
  padding: "14px 16px",
  borderRadius: 12,
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
};

const tableWrapStyle = {
  display: "grid",
  gap: 0,
  overflowX: "auto",
};

const tableHeadStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(160px,1.2fr) 100px minmax(200px,2fr) minmax(220px,1fr)",
  gap: 12,
  paddingBottom: 12,
  color: "#64748b",
  textTransform: "uppercase",
  fontSize: 12,
  letterSpacing: "0.12em",
};

const tableRowStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(160px,1.2fr) 100px minmax(200px,2fr) minmax(220px,1fr)",
  gap: 12,
  alignItems: "center",
  padding: "14px 0",
  borderTop: "1px solid #e2e8f0",
};

const inlineDeleteStyle = {
  minHeight: 32,
  border: "1px solid #fecaca",
  borderRadius: 10,
  background: "#fff1f2",
  color: "#b91c1c",
  cursor: "pointer",
  padding: "0 12px",
};

const rowActionsStyle = {
  display: "flex",
  gap: 8,
  flexWrap: "wrap",
  alignItems: "center",
};

const inlineViewStyle = {
  minHeight: 32,
  padding: "0 12px",
  borderRadius: 10,
  background: "#2563eb",
  color: "#ffffff",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};

const inlineManageStyle = {
  minHeight: 32,
  padding: "0 12px",
  borderRadius: 10,
  border: "1px solid #cbd5e1",
  background: "#ffffff",
  color: "#0f172a",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};

const recentGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: 16,
};

const recentCardStyle = {
  display: "grid",
  gap: 10,
  padding: 18,
  borderRadius: 16,
  border: "1px solid #e2e8f0",
  background: "#f8fafc",
};
