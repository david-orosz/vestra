import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getCurrentDeveloper } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardPage() {
  const dev = await getCurrentDeveloper();
  if (!dev) {
    redirect("/login");
  }

  // Resolve active organization
  const organizations = await prisma.organization.findMany({
    where: { developerId: dev.id },
    orderBy: { createdAt: "asc" },
  });

  const cookieStore = await cookies();
  const activeOrgId = cookieStore.get("vestra_active_org")?.value;
  const activeOrg = organizations.find((o) => o.id === activeOrgId) || organizations[0];

  if (!activeOrg) {
    return <div>No organization found. Please reload.</div>;
  }

  // Fetch counts
  const [totalUsers, totalApiKeys, totalLogs, recentLogs] = await Promise.all([
    prisma.user.count({ where: { organizationId: activeOrg.id } }),
    prisma.apiKey.count({ where: { organizationId: activeOrg.id } }),
    prisma.analyticsLog.count({ where: { organizationId: activeOrg.id } }),
    prisma.analyticsLog.findMany({
      where: { organizationId: activeOrg.id },
      orderBy: { timestamp: "desc" },
      take: 8,
    }),
  ]);

  // Aggregate event types for custom chart
  const successLogs = await prisma.analyticsLog.count({
    where: { organizationId: activeOrg.id, status: "success" },
  });
  const failedLogs = await prisma.analyticsLog.count({
    where: { organizationId: activeOrg.id, status: "failed" },
  });

  // Calculate sandbox auto-clear timer
  let hoursRemaining = 24;
  if (activeOrg.isSandbox) {
    const lastCleared = new Date(activeOrg.lastClearedAt).getTime();
    const elapsed = new Date().getTime() - lastCleared;
    hoursRemaining = Math.max(0, Math.round((24 * 60 * 60 * 1000 - elapsed) / (1000 * 60 * 60)));
  }

  // Inline charts logic
  const totalChartLogs = successLogs + failedLogs;
  const successPercent = totalChartLogs > 0 ? (successLogs / totalChartLogs) * 100 : 0;
  const failedPercent = totalChartLogs > 0 ? (failedLogs / totalChartLogs) * 100 : 0;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
        <div>
          <h1 style={{ marginBottom: "6px" }}>Dashboard</h1>
          <p>Overview and activity for <strong style={{ color: "var(--text-main)" }}>{activeOrg.name}</strong></p>
        </div>
      </div>

      {/* Sandbox Warning Banner */}
      {activeOrg.isSandbox && (
        <div style={{
          backgroundColor: "rgba(245, 158, 11, 0.1)",
          border: "1px solid rgba(245, 158, 11, 0.2)",
          borderRadius: "var(--radius-md)",
          padding: "16px 20px",
          marginBottom: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
        }} id="sandbox-warning-banner">
          <div>
            <h4 style={{ color: "#f59e0b", marginBottom: "4px", fontSize: "1rem" }}>Sandbox Auto-Clear Active</h4>
            <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>
              This is a sandbox environment. All end-users and analytics logs will be cleared automatically every 24 hours.
            </p>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <span style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 600, display: "block" }}>
              AUTO-CLEARING IN
            </span>
            <span style={{ fontSize: "1.25rem", color: "#f59e0b", fontWeight: 800 }}>
              ~{hoursRemaining} Hours
            </span>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid-3" style={{ marginBottom: "32px" }}>
        <div className="card" id="metric-users">
          <span style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 600 }}>TOTAL USERS</span>
          <h2 style={{ fontSize: "2.5rem", fontWeight: 800, margin: "8px 0 4px 0" }}>{totalUsers}</h2>
          <p style={{ fontSize: "0.85rem" }}>Registered customers</p>
        </div>

        <div className="card" id="metric-api-keys">
          <span style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 600 }}>ACTIVE API KEYS</span>
          <h2 style={{ fontSize: "2.5rem", fontWeight: 800, margin: "8px 0 4px 0" }}>{totalApiKeys}</h2>
          <p style={{ fontSize: "0.85rem" }}>Credentials authorized</p>
        </div>

        <div className="card" id="metric-logs">
          <span style={{ fontSize: "0.75rem", color: "var(--text-dark)", fontWeight: 600 }}>TOTAL EVENTS</span>
          <h2 style={{ fontSize: "2.5rem", fontWeight: 800, margin: "8px 0 4px 0" }}>{totalLogs}</h2>
          <p style={{ fontSize: "0.85rem" }}>Requests tracked</p>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: "32px" }}>
        {/* API Performance custom SVG chart card */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }} id="analytics-chart-card">
          <h3 style={{ fontSize: "1.1rem" }}>API Call Status</h3>
          <p style={{ fontSize: "0.85rem", marginTop: "-12px" }}>Distribution of authentication and server requests</p>
          
          {totalChartLogs === 0 ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "180px", color: "var(--text-dark)" }}>
              No API events logged yet.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px", marginTop: "10px" }}>
              <div style={{ height: "24px", width: "100%", display: "flex", borderRadius: "var(--radius-sm)", overflow: "hidden" }}>
                {successPercent > 0 && (
                  <div style={{ width: `${successPercent}%`, backgroundColor: "var(--success)" }} title={`Success: ${successLogs}`} />
                )}
                {failedPercent > 0 && (
                  <div style={{ width: `${failedPercent}%`, backgroundColor: "var(--danger)" }} title={`Failed: ${failedLogs}`} />
                )}
              </div>
              <div style={{ display: "flex", gap: "24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{ width: "12px", height: "12px", borderRadius: "50%", backgroundColor: "var(--success)" }} />
                  <span style={{ fontSize: "0.875rem" }}>Success ({successLogs})</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div style={{ width: "12px", height: "12px", borderRadius: "50%", backgroundColor: "var(--danger)" }} />
                  <span style={{ fontSize: "0.875rem" }}>Failed ({failedLogs})</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Integration snippet */}
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }} id="integration-snippet-card">
          <h3 style={{ fontSize: "1.1rem" }}>Quick Integration</h3>
          <p style={{ fontSize: "0.85rem", marginTop: "-8px" }}>Submit authorization calls from your backend service</p>
          
          <pre style={{
            backgroundColor: "var(--bg-input)",
            border: "1px solid var(--border-light)",
            borderRadius: "var(--radius-sm)",
            padding: "14px",
            fontSize: "0.8rem",
            color: "#e2e8f0",
            overflowX: "auto",
            fontFamily: "monospace",
          }}>
{`curl -X POST \\
  https://vestra.dev/api/v1/auth/signup \\
  -H "Authorization: Bearer vst_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "user@example.com",
    "password": "securepassword123"
  }'`}
          </pre>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="card" id="recent-activity-card">
        <h3 style={{ fontSize: "1.1rem", marginBottom: "16px" }}>Recent Activity Logs</h3>
        {recentLogs.length === 0 ? (
          <div style={{
            textAlign: "center",
            padding: "40px 20px",
            color: "var(--text-dark)",
            border: "1px dashed var(--border-light)",
            borderRadius: "var(--radius-sm)",
          }} id="empty-activity-state">
            No activity tracked yet. Issue an API key and query the `/api/v1/auth` endpoints to see live events.
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Status</th>
                  <th>IP Address</th>
                  <th>User Agent</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td style={{ fontWeight: 600 }}>{log.event}</td>
                    <td>
                      <span className={`badge ${log.status === "success" ? "badge-prod" : "badge-sandbox"}`} style={{ fontSize: "0.7rem" }}>
                        {log.status}
                      </span>
                    </td>
                    <td>{log.ipAddress || "N/A"}</td>
                    <td style={{
                      maxWidth: "200px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      color: "var(--text-dark)",
                    }} title={log.userAgent || "N/A"}>
                      {log.userAgent || "N/A"}
                    </td>
                    <td>{new Date(log.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
