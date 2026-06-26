"use client";

import { useState, useEffect } from "react";

interface User {
  id: string;
  email: string;
  metadata: string; // JSON string
  createdAt: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Search and selection
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedUserIds, setExpandedUserIds] = useState<Set<string>>(new Set());

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load users.");
      } else {
        setUsers(data.users);
      }
    } catch (err) {
      setError("Failed to fetch users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!confirm(`Are you sure you want to delete the user "${email}"? They will be permanently removed from this organization.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "Failed to delete user.");
      } else {
        setUsers(users.filter((u) => u.id !== userId));
      }
    } catch (err) {
      alert("Failed to connect to server.");
    }
  };

  const toggleExpand = (userId: string) => {
    const next = new Set(expandedUserIds);
    if (next.has(userId)) {
      next.delete(userId);
    } else {
      next.add(userId);
    }
    setExpandedUserIds(next);
  };

  const filteredUsers = users.filter((u) =>
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      {/* Header and Search */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
        <div>
          <h1 style={{ marginBottom: "6px" }}>End Users</h1>
          <p>View and manage all registered customers belonging to this organization.</p>
        </div>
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

      {/* Control Panel */}
      <div className="card" style={{ marginBottom: "24px", padding: "16px 20px" }}>
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-dark)" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
          </svg>
          <input
            type="text"
            placeholder="Search users by email address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flexGrow: 1,
              backgroundColor: "transparent",
              border: "none",
              padding: "4px 0",
              fontSize: "0.95rem",
              boxShadow: "none"
            }}
            id="user-search-input"
          />
        </div>
      </div>

      {/* Users Card */}
      <div className="card">
        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "var(--text-dark)" }}>
            Loading user list...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div style={{
            textAlign: "center",
            padding: "40px 20px",
            color: "var(--text-dark)",
            border: "1px dashed var(--border-light)",
            borderRadius: "var(--radius-sm)",
          }} id="empty-users-state">
            {searchTerm ? "No users match your search." : "No users registered yet. Integrate Vestra authentication APIs to sign up users."}
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style={{ width: "40px" }}></th>
                  <th>User Email</th>
                  <th>User ID</th>
                  <th>Created At</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const isExpanded = expandedUserIds.has(user.id);
                  let parsedMetadata = {};
                  try {
                    parsedMetadata = JSON.parse(user.metadata || "{}");
                  } catch (e) {}

                  return (
                    <span key={user.id} style={{ display: "table-row-group" }}>
                      <tr>
                        <td>
                          <button
                            onClick={() => toggleExpand(user.id)}
                            style={{
                              background: "none",
                              border: "none",
                              color: "var(--text-dark)",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)",
                              transition: "transform 0.15s ease"
                            }}
                            className="expand-metadata-btn"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <path d="m9 18 6-6-6-6"/>
                            </svg>
                          </button>
                        </td>
                        <td style={{ fontWeight: 600 }}>{user.email}</td>
                        <td>
                          <code style={{ fontFamily: "monospace", color: "var(--text-dark)", fontSize: "0.8rem" }}>{user.id}</code>
                        </td>
                        <td>{new Date(user.createdAt).toLocaleString()}</td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            onClick={() => handleDeleteUser(user.id, user.email)}
                            style={{ padding: "4px 10px" }}
                            className="btn btn-danger btn-sm delete-user-btn"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan={5} style={{ backgroundColor: "var(--bg-input)", padding: "16px 24px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                              <span style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 600 }}>
                                PROFILE METADATA (JSON)
                              </span>
                              <pre style={{
                                margin: 0,
                                fontSize: "0.825rem",
                                color: "#e2e8f0",
                                fontFamily: "monospace",
                                overflowX: "auto",
                                whiteSpace: "pre-wrap"
                              }}>
                                {JSON.stringify(parsedMetadata, null, 2)}
                              </pre>
                            </div>
                          </td>
                        </tr>
                      )}
                    </span>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
