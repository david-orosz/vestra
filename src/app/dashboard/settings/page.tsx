"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Organization {
  id: string;
  name: string;
  isSandbox: boolean;
  dashboardEnabled: boolean;
}

export default function SettingsPage() {
  const router = useRouter();
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [isSandbox, setIsSandbox] = useState(false);
  const [dashboardEnabled, setDashboardEnabled] = useState(true);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/organizations/active");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load settings.");
      } else {
        setOrg(data.organization);
        setName(data.organization.name);
        setIsSandbox(data.organization.isSandbox);
        setDashboardEnabled(data.organization.dashboardEnabled);
      }
    } catch (err) {
      setError("Failed to fetch organization settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!name.trim()) return;

    setUpdating(true);

    try {
      const res = await fetch("/api/organizations/active", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, isSandbox, dashboardEnabled }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to update settings.");
      } else {
        setSuccessMsg("Settings updated successfully!");
        setOrg(data.organization);
        router.refresh();
      }
    } catch (err) {
      setError("Connection error. Try again.");
    } finally {
      setUpdating(false);
    }
  };

  const handleManualReset = async () => {
    if (!org) return;
    if (!confirm("WARNING: This will permanently delete all end-users and analytics logs from this organization database. This action cannot be undone. Do you wish to proceed?")) {
      return;
    }

    setResetting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/organizations/active/reset", {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to wipe data.");
      } else {
        setSuccessMsg("All sandbox organization user and activity logs have been wiped successfully.");
        router.refresh();
      }
    } catch (err) {
      setError("Failed to trigger reset.");
    } finally {
      setResetting(false);
    }
  };

  if (loading) {
    return <div style={{ color: "var(--text-dark)" }}>Loading settings...</div>;
  }

  return (
    <div style={{ maxWidth: "600px" }}>
      {/* Header */}
      <div style={{ marginBottom: "32px" }}>
        <h1 style={{ marginBottom: "6px" }}>Settings</h1>
        <p>Manage configurations and data policy for your organization.</p>
      </div>

      {successMsg && (
        <div style={{
          backgroundColor: "rgba(16, 185, 129, 0.1)",
          border: "1px solid rgba(16, 185, 129, 0.2)",
          color: "var(--success)",
          padding: "12px",
          borderRadius: "var(--radius-sm)",
          fontSize: "0.875rem",
          marginBottom: "24px"
        }} id="settings-success-alert">
          {successMsg}
        </div>
      )}

      {error && (
        <div style={{
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgba(239, 68, 68, 0.2)",
          color: "var(--danger)",
          padding: "12px",
          borderRadius: "var(--radius-sm)",
          fontSize: "0.875rem",
          marginBottom: "24px"
        }} id="settings-error-alert">
          {error}
        </div>
      )}

      {/* Main Settings Card */}
      <div className="card" style={{ marginBottom: "32px" }} id="general-settings-card">
        <h3 style={{ fontSize: "1.1rem", marginBottom: "20px" }}>General Configuration</h3>
        
        <form onSubmit={handleUpdateSettings}>
          <div style={{ marginBottom: "18px" }}>
            <label htmlFor="settingsOrgName">Organization Name</label>
            <input
              type="text"
              id="settingsOrgName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", marginBottom: "16px" }}>
            <input
              type="checkbox"
              id="settingsOrgSandbox"
              checked={isSandbox}
              onChange={(e) => setIsSandbox(e.target.checked)}
              style={{ width: "auto", cursor: "pointer", marginTop: "4px" }}
            />
            <div>
              <label htmlFor="settingsOrgSandbox" style={{ margin: 0, cursor: "pointer", color: "var(--text-main)" }}>
                Sandbox Environment
              </label>
              <span style={{ fontSize: "0.8rem", color: "var(--text-dark)" }}>
                Automatically deletes end-users and analytics logs older than 24 hours. Ideal for local development.
              </span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", marginBottom: "24px" }}>
            <input
              type="checkbox"
              id="settingsDashboardToggle"
              checked={dashboardEnabled}
              onChange={(e) => setDashboardEnabled(e.target.checked)}
              style={{ width: "auto", cursor: "pointer", marginTop: "4px" }}
            />
            <div>
              <label htmlFor="settingsDashboardToggle" style={{ margin: 0, cursor: "pointer", color: "var(--text-main)" }}>
                End-User Dashboard Access
              </label>
              <span style={{ fontSize: "0.8rem", color: "var(--text-dark)" }}>
                Allow end-users of this organization to sign in to their profile portal (if disabled, users are API-only).
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={updating}
            id="settings-save-btn"
          >
            {updating ? "Saving..." : "Save Settings"}
          </button>
        </form>
      </div>

      {/* Danger Zone Card */}
      {org?.isSandbox && (
        <div className="card" style={{ borderColor: "rgba(239, 68, 68, 0.4)" }} id="danger-zone-settings-card">
          <h3 style={{ fontSize: "1.1rem", color: "var(--danger)", marginBottom: "8px" }}>Danger Zone</h3>
          <p style={{ fontSize: "0.85rem", color: "var(--text-dark)", marginBottom: "20px" }}>
            Destructive actions for this Sandbox organization database.
          </p>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
            <div>
              <strong style={{ fontSize: "0.9rem", display: "block", marginBottom: "4px" }}>Wipe All Organization Data</strong>
              <span style={{ fontSize: "0.8rem", color: "var(--text-dark)" }}>
                Instantly clear all customer accounts and event activity logs. Active API Keys are preserved.
              </span>
            </div>
            <button
              onClick={handleManualReset}
              className="btn btn-danger"
              disabled={resetting}
              id="settings-wipe-data-btn"
            >
              {resetting ? "Wiping..." : "Wipe Data"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
