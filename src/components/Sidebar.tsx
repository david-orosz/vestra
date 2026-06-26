"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

interface Org {
  id: string;
  name: string;
  isSandbox: boolean;
}

interface SidebarProps {
  developerEmail: string;
  organizations: Org[];
  activeOrgId: string;
}

export default function Sidebar({ developerEmail, organizations, activeOrgId }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [newOrgSandbox, setNewOrgSandbox] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeOrg = organizations.find((o) => o.id === activeOrgId) || organizations[0];

  const handleSwitchOrg = async (orgId: string) => {
    setDropdownOpen(false);
    try {
      const res = await fetch("/api/auth/active-org", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId: orgId }),
      });

      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error("Failed to switch organization", err);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newOrgName.trim()) {
      setError("Organization name is required.");
      return;
    }

    setCreating(true);

    try {
      const res = await fetch("/api/organizations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newOrgName, isSandbox: newOrgSandbox }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create organization.");
      } else {
        setModalOpen(false);
        setNewOrgName("");
        setNewOrgSandbox(true);
        router.refresh();
      }
    } catch (err) {
      setError("Connection error. Try again.");
    } finally {
      setCreating(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const res = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (res.ok) {
        router.push("/login");
        router.refresh();
      }
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const navLinks = [
    { name: "Overview", href: "/dashboard" },
    { name: "End Users", href: "/dashboard/users" },
    { name: "API Keys", href: "/dashboard/api-keys" },
    { name: "Settings", href: "/dashboard/settings" },
  ];

  return (
    <>
      <aside className="sidebar" style={{ gap: "24px" }} id="dashboard-sidebar">
        {/* Org Switcher Header */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px",
              backgroundColor: "var(--bg-input)",
              border: "1px solid var(--border-light)",
              borderRadius: "var(--radius-sm)",
              color: "var(--text-main)",
              cursor: "pointer",
              textAlign: "left",
              fontWeight: 600,
            }}
            id="org-switcher-dropdown-btn"
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
              <span style={{ fontSize: "0.95rem" }}>{activeOrg?.name}</span>
              <span style={{ fontSize: "0.7rem", color: "var(--text-dark)" }}>Switch Organization</span>
            </div>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </button>

          {dropdownOpen && (
            <div style={{
              position: "absolute",
              top: "100%",
              left: 0,
              right: 0,
              backgroundColor: "var(--bg-card)",
              border: "1px solid var(--border-light)",
              borderRadius: "var(--radius-sm)",
              marginTop: "4px",
              zIndex: 50,
              boxShadow: "var(--shadow-lg)",
              maxHeight: "260px",
              overflowY: "auto",
              padding: "6px",
            }} id="org-switcher-dropdown-list">
              <div style={{ fontSize: "0.75rem", padding: "8px", color: "var(--text-dark)", fontWeight: 600 }}>
                ORGANIZATIONS
              </div>
              {organizations.map((org) => (
                <button
                  key={org.id}
                  onClick={() => handleSwitchOrg(org.id)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 10px",
                    background: "none",
                    border: "none",
                    color: org.id === activeOrgId ? "var(--primary)" : "var(--text-main)",
                    cursor: "pointer",
                    textAlign: "left",
                    borderRadius: "4px",
                    fontSize: "0.9rem",
                    fontWeight: org.id === activeOrgId ? 600 : 400,
                  }}
                  className="org-item-btn"
                >
                  <span>{org.name}</span>
                  <span
                    className={`badge ${org.isSandbox ? "badge-sandbox" : "badge-prod"}`}
                    style={{ fontSize: "0.6rem", padding: "1px 6px" }}
                  >
                    {org.isSandbox ? "Sandbox" : "Prod"}
                  </span>
                </button>
              ))}

              <div style={{ borderTop: "1px solid var(--border-light)", marginTop: "6px", paddingTop: "6px" }} />
              
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  setModalOpen(true);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 10px",
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: "0.9rem",
                }}
                id="create-new-org-btn"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M5 12h14M12 5v14"/>
                </svg>
                Create Organization
              </button>
            </div>
          )}
        </div>

        {/* Sandbox Indicator badge */}
        <div style={{ display: "flex" }}>
          {activeOrg?.isSandbox ? (
            <span className="badge badge-sandbox" style={{ width: "100%", justifyContent: "center", padding: "6px 12px" }}>
              Sandbox Environment
            </span>
          ) : (
            <span className="badge badge-prod" style={{ width: "100%", justifyContent: "center", padding: "6px 12px" }}>
              Production Environment
            </span>
          )}
        </div>

        {/* Sidebar Navigation */}
        <nav style={{ display: "flex", flexDirection: "column", gap: "6px", flexGrow: 1 }}>
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                style={{
                  display: "block",
                  padding: "10px 14px",
                  borderRadius: "var(--radius-sm)",
                  color: isActive ? "#ffffff" : "var(--text-muted)",
                  backgroundColor: isActive ? "var(--border-light)" : "transparent",
                  fontWeight: isActive ? 600 : 500,
                  fontSize: "0.95rem",
                  transition: "all 0.15s ease",
                }}
                className={isActive ? "sidebar-nav-link active" : "sidebar-nav-link"}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Profile Details */}
        <div style={{
          borderTop: "1px solid var(--border-light)",
          paddingTop: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}>
          <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 600 }}>SIGNED IN AS</span>
            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
              {developerEmail}
            </span>
          </div>

          <button
            onClick={handleSignOut}
            className="btn btn-secondary btn-sm"
            style={{ width: "100%", justifyContent: "center" }}
            id="sidebar-signout-btn"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Create Org Modal */}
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
        }} id="create-org-modal">
          <div className="card" style={{ width: "100%", maxWidth: "460px", padding: "28px" }}>
            <h3 style={{ fontSize: "1.35rem", marginBottom: "8px" }}>Create New Organization</h3>
            <p style={{ fontSize: "0.9rem", color: "var(--text-dark)", marginBottom: "20px" }}>
              Establish a new independent user pool.
            </p>

            {error && (
              <div style={{
                backgroundColor: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.2)",
                color: "var(--danger)",
                padding: "10px",
                borderRadius: "var(--radius-sm)",
                fontSize: "0.85rem",
                marginBottom: "16px"
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleCreateOrg}>
              <div style={{ marginBottom: "18px" }}>
                <label htmlFor="modalOrgName">Organization Name</label>
                <input
                  type="text"
                  id="modalOrgName"
                  placeholder="e.g., Acme SaaS"
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px" }}>
                <input
                  type="checkbox"
                  id="modalOrgSandbox"
                  checked={newOrgSandbox}
                  onChange={(e) => setNewOrgSandbox(e.target.checked)}
                  style={{ width: "auto", cursor: "pointer" }}
                />
                <label htmlFor="modalOrgSandbox" style={{ margin: 0, cursor: "pointer" }}>
                  Sandbox Mode (Auto-clears data every 24 hours)
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={creating}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating}
                  id="modal-create-org-submit"
                >
                  {creating ? "Creating..." : "Create Organization"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
