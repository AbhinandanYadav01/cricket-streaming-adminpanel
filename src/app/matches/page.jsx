"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { buildPublicMatchUrl, request } from "@/lib/api";

const initialForm = {
  team1: "",
  team2: "",
  match_type: "T20",
  venue: "",
  start_time: "",
  status: "upcoming",
  iframe_url: "",
  backup_iframe_url: "",
  extra_iframe_urls: [""],
  thumbnail: "",
  summary: "",
};

export default function MatchesPage() {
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
      setMatches(data.matches || []);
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
    setSaving(true);
    setError("");
    setMessage("");

    const team1 = form.team1.trim();
    const team2 = form.team2.trim();
    const venue = form.venue.trim();
    const primaryUrl = form.iframe_url.trim();
    const backupUrl = form.backup_iframe_url.trim();
    const extraUrls = (form.extra_iframe_urls || []).map((url) => url.trim()).filter(Boolean);
    const startDate = form.start_time ? new Date(form.start_time) : null;

    if (!team1 || !team2 || !form.match_type || !venue || !form.start_time || !form.status) {
      setError("Please fill team 1, team 2, match type, venue, start date/time, and status.");
      setSaving(false);
      return;
    }

    if (!startDate || Number.isNaN(startDate.getTime())) {
      setError("Please enter a valid match start date and time.");
      setSaving(false);
      return;
    }

    try {
      const data = await request("/api/admin/matches", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          team1,
          team2,
          match_type: form.match_type,
          venue,
          start_time: startDate.toISOString(),
          status: form.status,
          thumbnail: form.thumbnail.trim(),
          summary: form.summary.trim(),
          title: `${team1} vs ${team2}`,
          streams: [
            primaryUrl ? { iframeUrl: primaryUrl, isPrimary: true, displayOrder: 1 } : null,
            backupUrl ? { iframeUrl: backupUrl, displayOrder: 2 } : null,
            ...extraUrls
              .map((url, index) => ({
                iframeUrl: url,
                displayOrder: 3 + index,
              })),
          ].filter(Boolean),
        }),
      });

      setMatches((current) => [data.match, ...current]);
      setForm(initialForm);
      setMessage("Match created successfully.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError("");
    setMessage("");

    try {
      await request(`/api/admin/matches/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setMatches((current) => current.filter((match) => match.id !== id));
      setMessage("Match deleted.");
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
          <p style={eyebrowStyle}>Matches</p>
          <h1 style={{ margin: "10px 0 0", fontSize: 44 }}>Manage Matches</h1>
          <p style={{ color: "#64748b", maxWidth: 760 }}>
            Add matches, update stream URLs, and keep your match schedule organized.
          </p>
        </div>
      </header>

      {message ? <p style={successStyle}>{message}</p> : null}
      {error ? <p style={errorStyle}>{error}</p> : null}

      <div style={gridStyle}>
        <section style={panelStyle}>
          <p style={eyebrowStyle}>Add Match</p>
          <h2 style={titleStyle}>Create new listing</h2>
          <p style={helperTextStyle}>
            Stream fields accept embeddable page URLs and direct HLS `.m3u8` links.
          </p>

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
            <div style={rowStyle}>
              <input value={form.team1} onChange={(e) => setForm((c) => ({ ...c, team1: e.target.value }))} placeholder="Team 1 name" style={fieldStyle} required />
              <input value={form.team2} onChange={(e) => setForm((c) => ({ ...c, team2: e.target.value }))} placeholder="Team 2 name" style={fieldStyle} required />
            </div>
            <div style={rowStyle}>
              <select value={form.match_type} onChange={(e) => setForm((c) => ({ ...c, match_type: e.target.value }))} style={fieldStyle} required>
                <option value="T20">T20</option>
                <option value="ODI">ODI</option>
                <option value="TEST">Test</option>
              </select>
              <select value={form.status} onChange={(e) => setForm((c) => ({ ...c, status: e.target.value }))} style={fieldStyle} required>
                <option value="upcoming">Upcoming</option>
                <option value="live">Live</option>
                <option value="finished">Finished</option>
              </select>
            </div>
            <input value={form.venue} onChange={(e) => setForm((c) => ({ ...c, venue: e.target.value }))} placeholder="Venue" style={fieldStyle} required />
            <input type="datetime-local" value={form.start_time} onChange={(e) => setForm((c) => ({ ...c, start_time: e.target.value }))} style={fieldStyle} required />
            <input type="url" value={form.iframe_url} onChange={(e) => setForm((c) => ({ ...c, iframe_url: e.target.value }))} placeholder="Primary stream URL or .m3u8" style={fieldStyle} />
            <input type="url" value={form.backup_iframe_url} onChange={(e) => setForm((c) => ({ ...c, backup_iframe_url: e.target.value }))} placeholder="Backup stream URL or .m3u8" style={fieldStyle} />
            {(form.extra_iframe_urls || []).map((value, index) => (
              <div key={`extra-iframe-${index}`} style={rowStyle}>
                <input
                  type="url"
                  value={value}
                  onChange={(e) =>
                    setForm((c) => {
                      const next = [...(c.extra_iframe_urls || [])];
                      next[index] = e.target.value;
                      return { ...c, extra_iframe_urls: next };
                    })
                  }
                  placeholder={`Extra stream URL ${index + 1}`}
                  style={fieldStyle}
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((c) => {
                      const next = [...(c.extra_iframe_urls || [])];
                      next.splice(index, 1);
                      return { ...c, extra_iframe_urls: next.length ? next : [""] };
                    })
                  }
                  style={inlineDeleteStyle}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setForm((c) => ({
                  ...c,
                  extra_iframe_urls: [...(c.extra_iframe_urls || []), ""],
                }))
              }
              style={addButtonStyle}
            >
              + Add another stream URL
            </button>
            <input type="url" value={form.thumbnail} onChange={(e) => setForm((c) => ({ ...c, thumbnail: e.target.value }))} placeholder="Thumbnail image URL" style={fieldStyle} />
            <textarea value={form.summary} onChange={(e) => setForm((c) => ({ ...c, summary: e.target.value }))} placeholder="Short summary" style={textareaStyle} />
            <button type="submit" disabled={saving} style={buttonStyle}>
              {saving ? "Saving..." : "Save Match"}
            </button>
          </form>
        </section>

        <section style={panelStyle}>
          <p style={eyebrowStyle}>Matches</p>
          <h2 style={titleStyle}>Current listings</h2>
          {loading ? <p style={{ color: "#64748b" }}>Loading matches...</p> : null}
          {!loading ? (
            <div style={tableWrapStyle}>
              <div style={tableHeadStyle}>
                <span>Match</span>
                <span>Status</span>
                <span>Type</span>
                <span>Streams</span>
                <span>Action</span>
              </div>
              {orderedMatches.map((match) => (
                <div key={match.id} style={tableRowStyle}>
                  <div>
                    <strong style={{ display: "block" }}>{match.title}</strong>
                    <span style={{ color: "#64748b" }}>{match.venue}</span>
                  </div>
                  <span>{match.status}</span>
                  <span>{match.match_type}</span>
                  <span>{match.streams?.length || 0}</span>
                  <div style={tableActionStyle}>
                    <a href={buildPublicMatchUrl(match.slug)} target="_blank" rel="noreferrer" style={inlineViewStyle}>
                      View
                    </a>
                    <Link href="/streams" style={inlineManageStyle}>
                      Streams
                    </Link>
                    <button type="button" onClick={() => handleDelete(match.id)} style={inlineDeleteStyle}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </div>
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
  padding: 0,
  borderRadius: 0,
  border: "none",
  background: "transparent",
  boxShadow: "none",
  overflow: "visible"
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
  marginBottom: 8,
  fontSize: 28,
};

const helperTextStyle = {
  marginTop: 0,
  marginBottom: 18,
  color: "#64748b",
  lineHeight: 1.6,
};

const rowStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  gap: 14,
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

const textareaStyle = {
  ...fieldStyle,
  minHeight: 110,
  padding: 14,
  resize: "vertical",
};

const buttonStyle = {
  minHeight: 50,
  width: "100%",
  marginTop: 6,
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

const tableHeadStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(180px,2fr) 90px 80px 70px minmax(220px,1fr)",
  gap: 14,
  paddingBottom: 12,
  color: "#64748b",
  textTransform: "uppercase",
  fontSize: 12,
  letterSpacing: "0.12em",
};

const tableRowStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(180px,2fr) 90px 80px 70px minmax(220px,1fr)",
  gap: 14,
  alignItems: "center",
  padding: "16px 0",
  borderTop: "1px solid #e2e8f0",
};

const tableWrapStyle = {
  display: "grid",
  gap: 0,
  overflowX: "visible",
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

const addButtonStyle = {
  minHeight: 40,
  border: "1px dashed #cbd5f5",
  borderRadius: 10,
  background: "#eef2ff",
  color: "#1d4ed8",
  cursor: "pointer",
};

const tableActionStyle = {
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
