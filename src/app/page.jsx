"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAdminAuth } from "@/components/AdminAuthProvider";
import { buildPublicMatchUrl, request } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, token } = useAdminAuth();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    void loadMatches();
  }, [isAuthenticated, token]);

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

  const recentMatches = useMemo(
    () =>
      [...matches]
        .sort((a, b) => new Date(b.start_time) - new Date(a.start_time))
        .slice(0, 8),
    [matches],
  );

  const summary = useMemo(
    () => ({
      total: matches.length,
      live: matches.filter((match) => match.status === "live").length,
      streams: matches.reduce((count, match) => count + (match.streams?.length || 0), 0),
    }),
    [matches],
  );

  if (!isAuthenticated) {
    return null;
  }

  return (
    <AdminShell>
      <header style={heroStyle}>
        <div>
          <p style={eyebrowStyle}>Control Center</p>
          <h1 style={{ margin: "10px 0 0", fontSize: 48 }}>Admin Dashboard</h1>
          <p style={{ color: "#64748b", maxWidth: 760 }}>
            Manage recent matches, open the public view instantly, and jump straight to stream changes.
          </p>
        </div>
      </header>

      {error ? <p style={errorStyle}>{error}</p> : null}

      <section style={statsGridStyle}>
        <article style={statCardStyle}>
          <p style={eyebrowStyle}>Matches</p>
          <strong style={statValueStyle}>{summary.total}</strong>
          <span style={statLabelStyle}>Total listings</span>
        </article>
        <article style={statCardStyle}>
          <p style={eyebrowStyle}>Live</p>
          <strong style={statValueStyle}>{summary.live}</strong>
          <span style={statLabelStyle}>Matches currently live</span>
        </article>
        <article style={statCardStyle}>
          <p style={eyebrowStyle}>Streams</p>
          <strong style={statValueStyle}>{summary.streams}</strong>
          <span style={statLabelStyle}>Attached stream sources</span>
        </article>
      </section>

      <section style={panelStyle}>
        <div style={sectionHeadStyle}>
          <div>
            <p style={eyebrowStyle}>Recent Matches</p>
            <h2 style={titleStyle}>Open, test, and update quickly</h2>
          </div>
          <div style={actionRowStyle}>
            <Link href="/matches" style={secondaryLinkStyle}>
              Manage Matches
            </Link>
            <Link href="/streams" style={primaryLinkStyle}>
              Manage Streams
            </Link>
          </div>
        </div>

        {loading ? <p style={{ color: "#64748b" }}>Loading matches...</p> : null}

        {!loading ? (
          <div style={tableWrapStyle}>
            <div style={tableHeadStyle}>
              <span>Match</span>
              <span>Status</span>
              <span>Type</span>
              <span>Streams</span>
              <span>View</span>
            </div>
            {recentMatches.map((match) => (
              <div key={match.id} style={tableRowStyle}>
                <div>
                  <strong style={{ display: "block" }}>{match.title}</strong>
                  <span style={{ color: "#64748b" }}>{match.venue}</span>
                </div>
                <span>{match.status}</span>
                <span>{match.match_type}</span>
                <span>{match.streams?.length || 0}</span>
                <div style={rowActionsStyle}>
                  <a href={buildPublicMatchUrl(match.slug)} target="_blank" rel="noreferrer" style={primaryLinkStyle}>
                    View
                  </a>
                  <Link href="/streams" style={secondaryLinkStyle}>
                    Change URL
                  </Link>
                </div>
              </div>
            ))}
            {!recentMatches.length ? <p style={{ color: "#64748b" }}>No recent matches yet.</p> : null}
          </div>
        ) : null}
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

const statsGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
  gap: 20,
  marginBottom: 28,
};

const statCardStyle = {
  padding: 22,
  borderRadius: 18,
  border: "1px solid #e5e7eb",
  background: "#ffffff",
  boxShadow: "0 12px 24px rgba(15,23,42,0.04)",
  display: "grid",
  gap: 8,
};

const statValueStyle = {
  fontSize: 40,
  color: "#0f172a",
};

const statLabelStyle = {
  color: "#64748b",
};

const sectionHeadStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: 20,
  alignItems: "center",
  marginBottom: 18,
};

const actionRowStyle = {
  display: "flex",
  gap: 10,
  flexWrap: "wrap",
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
  marginBottom: 0,
  fontSize: 28,
};

const errorStyle = {
  padding: "14px 16px",
  borderRadius: 12,
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
  marginBottom: 24,
};

const tableWrapStyle = {
  display: "grid",
  gap: 0,
  overflowX: "auto",
};

const tableHeadStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(220px,2fr) 90px 80px 70px minmax(180px,1fr)",
  gap: 14,
  paddingBottom: 12,
  color: "#64748b",
  textTransform: "uppercase",
  fontSize: 12,
  letterSpacing: "0.12em",
};

const tableRowStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(220px,2fr) 90px 80px 70px minmax(180px,1fr)",
  gap: 14,
  alignItems: "center",
  padding: "16px 0",
  borderTop: "1px solid #e2e8f0",
};

const rowActionsStyle = {
  display: "flex",
  gap: 8,
  flexWrap: "wrap",
};

const primaryLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 36,
  padding: "0 14px",
  borderRadius: 10,
  background: "#2563eb",
  color: "#ffffff",
};

const secondaryLinkStyle = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 36,
  padding: "0 14px",
  borderRadius: 10,
  border: "1px solid #cbd5e1",
  background: "#ffffff",
  color: "#0f172a",
};
