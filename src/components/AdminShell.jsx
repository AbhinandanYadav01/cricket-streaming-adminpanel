"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminAuth } from "./AdminAuthProvider";

export default function AdminShell({ children }) {
  const pathname = usePathname();
  const { user, logout } = useAdminAuth();

  return (
    <div style={{ minHeight: "100vh", padding: "24px 20px" }}>
      <div
        style={{
          maxWidth: 1480,
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "280px 1fr",
          gap: 28,
        }}
      >
        <aside
          style={{
            padding: 20,
            borderRadius: 18,
            border: "1px solid #e5e7eb",
            background: "#ffffff",
            boxShadow: "0 8px 20px rgba(15,23,42,0.08)",
          }}
        >
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span
              style={{
                width: 48,
                height: 48,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 12,
                background: "linear-gradient(135deg, #60a5fa, #38bdf8)",
                color: "#ffffff",
                fontWeight: 900,
              }}
            >
              CW
            </span>
            <div>
              <p style={{ margin: 0, fontSize: 10, letterSpacing: "0.32em", textTransform: "uppercase", color: "#94a3b8" }}>
                CricWave
              </p>
              <h1 style={{ margin: "6px 0 0", fontSize: 22, color: "#0f172a" }}>Admin Panel</h1>
            </div>
          </div>

          <nav style={{ display: "grid", gap: 10, marginTop: 24 }}>
            {menuItems.map((item) => (
              <Link key={item.label} href={item.href} style={navStyle(pathname === item.href)}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div
            style={{
              marginTop: 24,
              padding: 16,
              borderRadius: 14,
              border: "1px solid #e5e7eb",
              background: "#f8fafc",
            }}
          >
            <p style={{ margin: 0, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "#94a3b8" }}>
              Signed in
            </p>
            <h2 style={{ margin: "10px 0 4px", fontSize: 16, color: "#0f172a" }}>{user?.name || "Admin"}</h2>
            <p style={{ margin: 0, color: "#64748b" }}>{user?.email}</p>
            <button
              type="button"
              onClick={logout}
              style={{
                marginTop: 12,
                minHeight: 38,
                width: "100%",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                background: "#ffffff",
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              Logout
            </button>
          </div>
        </aside>

        <main style={{ padding: 10 }}>{children}</main>
      </div>
    </div>
  );
}

function navStyle(active) {
  return {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 14px",
    borderRadius: 10,
    background: active ? "#e0f2fe" : "transparent",
    color: active ? "#0f172a" : "#475569",
    fontSize: 14,
  };
}

const menuItems = [
  { label: "Dashboard", href: "/" },
  { label: "Matches", href: "/matches" },
  { label: "Leagues", href: "/leagues" },
  { label: "Teams", href: "/teams" },
  { label: "Streams", href: "/streams" },
  { label: "Highlights", href: "/highlights" },
  { label: "Pages", href: "/pages" },
  { label: "Ads", href: "/ads" },
  { label: "Users", href: "/users" },
  { label: "System Settings", href: "/settings" },
];
