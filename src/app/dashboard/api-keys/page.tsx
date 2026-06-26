"use client";

import { useState, useEffect } from "react";

interface ApiKey {
  id: string;
  name: string;
  maskedKey: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Modals and form state
  const [modalOpen, setModalOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [generating, setGenerating] = useState(false);
  
  // Freshly generated key state
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchKeys = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/api-keys");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load API keys.");
      } else {
        setKeys(data.keys);
      }
    } catch (err) {
      setError("Failed to fetch API keys.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
  }, []);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;

    setGenerating(true);
    setError(null);

    try {
      const res = await fetch("/api/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: keyName }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to generate key.");
      } else {
        setGeneratedKey(data.rawKey);
        setKeys([data.key, ...keys]);
        setModalOpen(false);
        setKeyName("");
      }
    } catch (err) {
      setError("Connection error. Try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleRevokeKey = async (keyId: string, name: string) => {
    if (!confirm(`Are you sure you want to revoke the API key "${name}"? Applications using this key will immediately lose access.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/api-keys/${keyId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to revoke key.");
      } else {
        setKeys(keys.filter((k) => k.id !== keyId));
      }
    } catch (err) {
      alert("Failed to connect to server.");
    }
  };

  const handleCopyKey = () => {
    if (!generatedKey) return;
    navigator.clipboard.writeText(generatedKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      {/* Page Title & Generate Button */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
        <div>
          <h1 style={{ marginBottom: "6px" }}>API Keys</h1>
          <p>Manage authentication credentials for your server integration.</p>
        </div>
        <button
          onClick={() => {
            setGeneratedKey(null);
            setModalOpen(true);
          }}
          className="btn btn-primary"
          id="generate-key-trigger-btn"
        >
          Generate API Key
        </button>
      </div>

      {error && (
        <div style={{
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgba(239, 68, 68, 0.2)",
          color: "var(--danger)",
          padding: "12px",
          borderRadius: "var(--radius-sm)",
          fontSize: "0.875rem",
          marginBottom: "24px"
        }}>
          {error}
        </div>
      )}

      {/* Freshly Generated Key Alert */}
      {generatedKey && (
        <div className="card" style={{
          backgroundColor: "rgba(99, 102, 241, 0.08)",
          border: "1px solid rgba(99, 102, 241, 0.3)",
          padding: "24px",
          marginBottom: "32px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }} id="new-key-success-alert">
          <div>
            <h4 style={{ color: "var(--primary)", fontSize: "1.05rem", marginBottom: "4px" }}>API Key Generated Successfully</h4>
            <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              Please copy this key now. For security reasons, **it will not be shown again**.
            </p>
          </div>

          <div style={{
            display: "flex",
            gap: "12px",
            alignItems: "center",
            backgroundColor: "var(--bg-input)",
            border: "1px solid var(--border-light)",
            borderRadius: "var(--radius-sm)",
            padding: "12px 16px",
          }}>
            <code style={{
              fontFamily: "monospace",
              fontSize: "0.95rem",
              color: "#ffffff",
              wordBreak: "break-all",
              flexGrow: 1,
            }}>
              {generatedKey}
            </code>
            <button
              onClick={handleCopyKey}
              className="btn btn-secondary btn-sm"
              style={{ flexShrink: 0 }}
              id="copy-generated-key-btn"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        </div>
      )}

      {/* Keys Table Card */}
      <div className="card">
        <h3 style={{ fontSize: "1.1rem", marginBottom: "16px" }}>Active Credentials</h3>
        
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "var(--text-dark)" }}>
            Loading API keys...
          </div>
        ) : keys.length === 0 ? (
          <div style={{
            textAlign: "center",
            padding: "40px 20px",
            color: "var(--text-dark)",
            border: "1px dashed var(--border-light)",
            borderRadius: "var(--radius-sm)",
          }} id="empty-keys-state">
            No API keys created yet. Generate a key to begin integrating Vestra with your service.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Key Name</th>
                  <th>Masked Token</th>
                  <th>Created At</th>
                  <th>Last Used At</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((key) => (
                  <tr key={key.id}>
                    <td style={{ fontWeight: 600 }}>{key.name}</td>
                    <td>
                      <code style={{ fontFamily: "monospace", color: "var(--text-muted)" }}>{key.maskedKey}</code>
                    </td>
                    <td>{new Date(key.createdAt).toLocaleString()}</td>
                    <td>{key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleString() : "Never used"}</td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        onClick={() => handleRevokeKey(key.id, key.name)}
                        style={{ padding: "4px 10px" }}
                        className="btn btn-danger btn-sm revoke-key-btn"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Generate Key Modal */}
      {modalOpen && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0,0,0,0.75)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 100,
          padding: "20px",
        }} id="generate-key-modal">
          <div className="card" style={{ width: "100%", maxWidth: "460px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.35rem", marginBottom: "8px" }}>Generate API Key</h3>
            <p style={{ fontSize: "0.9rem", color: "var(--text-dark)", marginBottom: "20px" }}>
              Provide a name to describe where this API key will be used.
            </p>

            <form onSubmit={handleCreateKey}>
              <div style={{ marginBottom: "24px" }}>
                <label htmlFor="keyName">Key Description Name</label>
                <input
                  type="text"
                  id="keyName"
                  placeholder="e.g., Main Backend (Node.js)"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={generating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={generating}
                  id="modal-generate-submit-btn"
                >
                  {generating ? "Generating..." : "Generate Key"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
