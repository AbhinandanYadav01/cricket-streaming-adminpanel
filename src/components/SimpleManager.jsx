"use client";

import { useEffect, useState } from "react";
import { request } from "@/lib/api";

export default function SimpleManager({
  eyebrow,
  title,
  description,
  formTitle = "Create new entry",
  listTitle = "Current entries",
  nameLabel = "Name",
  tagLabel = "Tag",
  statusLabel = "Status",
  namePlaceholder = "Name",
  tagPlaceholder = "Short code",
  extraFields = [],
  apiType,
  token
}) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    name: "",
    tag: "",
    status: "active",
    meta: {}
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!apiType || !token) {
      return;
    }
    loadItems();
  }, [apiType, token]);

  async function loadItems() {
    try {
      setLoading(true);
      const data = await request(`/api/admin/items/${apiType}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setItems(data.items || []);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      return;
    }

    if (!apiType || !token) {
      setItems((current) => [
        {
          id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
          ...form,
        },
        ...current,
      ]);
      setForm({ name: "", tag: "", status: "active" });
      return;
    }

    try {
      setMessage("");
      setError("");
      const data = await request(`/api/admin/items/${apiType}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: form.name,
          tag: form.tag,
          status: form.status.toUpperCase(),
          meta: form.meta
        }),
      });
      setItems((current) => [data.item, ...current]);
      setForm({ name: "", tag: "", status: "active", meta: {} });
      setMessage("Saved successfully.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleDelete(id) {
    if (!apiType || !token) {
      setItems((current) => current.filter((item) => item.id !== id));
      return;
    }

    try {
      setMessage("");
      setError("");
      await request(`/api/admin/items/${apiType}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setItems((current) => current.filter((item) => item.id !== id));
      setMessage("Deleted.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <>
      <header style={heroStyle}>
        <div>
          <p style={eyebrowStyle}>{eyebrow}</p>
          <h1 style={{ marginTop: 8, fontSize: 42 }}>{title}</h1>
          <p style={{ color: "#64748b", marginTop: 8 }}>{description}</p>
        </div>
      </header>

      <div style={gridStyle}>
        <section style={panelStyle}>
          <p style={eyebrowStyle}>Add</p>
          <h2 style={titleStyle}>{formTitle}</h2>
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
            <label style={labelStyle}>
              {nameLabel}
              <input
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder={namePlaceholder}
                style={fieldStyle}
              />
            </label>
            <label style={labelStyle}>
              {tagLabel}
              <input
                value={form.tag}
                onChange={(event) => setForm((current) => ({ ...current, tag: event.target.value }))}
                placeholder={tagPlaceholder}
                style={fieldStyle}
              />
            </label>
            {extraFields.map((field) => (
              <label key={field.key} style={labelStyle}>
                {field.label}
                <input
                  type={field.type || "text"}
                  value={form.meta?.[field.key] || ""}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      meta: {
                        ...current.meta,
                        [field.key]: event.target.value
                      }
                    }))
                  }
                  placeholder={field.placeholder}
                  style={fieldStyle}
                />
              </label>
            ))}
            <label style={labelStyle}>
              {statusLabel}
              <select
                value={form.status}
                onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                style={fieldStyle}
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
            <button type="submit" style={buttonStyle}>
              Add
            </button>
          </form>
        </section>

        <section style={panelStyle}>
          <p style={eyebrowStyle}>List</p>
          <h2 style={titleStyle}>{listTitle}</h2>
          {message ? <p style={successStyle}>{message}</p> : null}
          {error ? <p style={errorStyle}>{error}</p> : null}
          <div style={tableWrapStyle}>
            <div style={tableHeadStyle}>
              <span>Name</span>
              <span>Tag</span>
              <span>Status</span>
              <span>Action</span>
            </div>
            {loading ? (
              <p style={{ color: "#87a1c7" }}>Loading...</p>
            ) : items.length === 0 ? (
              <p style={{ color: "#87a1c7" }}>No entries yet.</p>
            ) : (
              items.map((item) => (
                <div key={item.id} style={tableRowStyle}>
                  <span>{item.name}</span>
                  <span>{item.tag || "-"}</span>
                  <span>{item.status}</span>
                  <button type="button" onClick={() => handleDelete(item.id)} style={inlineDeleteStyle}>
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </>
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
  marginBottom: 18,
  fontSize: 28,
};

const labelStyle = {
  display: "grid",
  gap: 8,
  color: "#64748b",
  fontSize: 13,
  textTransform: "uppercase",
  letterSpacing: "0.12em",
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
  minHeight: 48,
  border: 0,
  borderRadius: 12,
  background: "#2563eb",
  color: "#ffffff",
  fontWeight: 700,
  cursor: "pointer",
};

const tableHeadStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(160px,2fr) 1fr 1fr 90px",
  gap: 12,
  paddingBottom: 12,
  color: "#64748b",
  textTransform: "uppercase",
  fontSize: 12,
  letterSpacing: "0.12em",
};

const tableRowStyle = {
  display: "grid",
  gridTemplateColumns: "minmax(160px,2fr) 1fr 1fr 90px",
  gap: 12,
  alignItems: "center",
  padding: "14px 0",
  borderTop: "1px solid #e2e8f0",
};
const tableWrapStyle = {
  display: "grid",
  gap: 0,
  overflowX: "auto",
};

const inlineDeleteStyle = {
  minHeight: 32,
  border: "1px solid #fecaca",
  borderRadius: 10,
  background: "#fff1f2",
  color: "#b91c1c",
  cursor: "pointer",
};

const successStyle = {
  marginBottom: 12,
  padding: "10px 12px",
  borderRadius: 12,
  background: "#ecfdf3",
  color: "#047857",
  border: "1px solid #bbf7d0",
};

const errorStyle = {
  marginBottom: 12,
  padding: "10px 12px",
  borderRadius: 12,
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
};
