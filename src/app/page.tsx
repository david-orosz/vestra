import Link from "next/link";

export default function LandingPage() {
  return (
    <main style={{
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      minHeight: "100vh",
      padding: "40px 20px",
      textAlign: "center",
      maxWidth: "800px",
      margin: "0 auto",
      gap: "24px"
    }}>
      <div style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "64px",
        height: "64px",
        borderRadius: "var(--radius-md)",
        backgroundColor: "var(--primary)",
        color: "#ffffff",
        fontSize: "2rem",
        fontWeight: 800,
        marginBottom: "16px"
      }}>
        V
      </div>
      
      <h1>Vestra</h1>
      
      <h2 style={{ color: "var(--text-muted)", fontWeight: 500, fontSize: "1.35rem", maxWidth: "40ch" }}>
        The multi-tenant Customer Identity & Access Management (CIAM) platform built for modern developers.
      </h2>
      
      <p style={{ maxWidth: "600px", fontSize: "1.05rem", color: "var(--text-dark)", lineHeight: "1.6" }}>
        Isolate user pools, generate secure API keys, toggle interactive customer dashboards, and track detailed access logs. Includes developer Sandbox mode with automatic 24-hour clearing.
      </p>

      <div style={{ display: "flex", gap: "16px", marginTop: "16px" }}>
        <Link href="/signup" className="btn btn-primary" id="landing-signup-btn">
          Create Free Account
        </Link>
        <Link href="/login" className="btn btn-secondary" id="landing-login-btn">
          Sign In
        </Link>
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "20px",
        width: "100%",
        marginTop: "48px"
      }}>
        <div className="card" style={{ textAlign: "left" }}>
          <h3 style={{ marginBottom: "8px", fontSize: "1.1rem" }}>Isolated Tenant Pools</h3>
          <p style={{ fontSize: "0.9rem" }}>Users are siloed per organization. Absolute data segregation, keeping user pools entirely separate.</p>
        </div>
        <div className="card" style={{ textAlign: "left" }}>
          <h3 style={{ marginBottom: "8px", fontSize: "1.1rem" }}>Developer APIs</h3>
          <p style={{ fontSize: "0.9rem" }}>Integrate authentication in minutes. Simple bearer token endpoint authorization for your backend.</p>
        </div>
        <div className="card" style={{ textAlign: "left" }}>
          <h3 style={{ marginBottom: "8px", fontSize: "1.1rem" }}>Testing Sandbox</h3>
          <p style={{ fontSize: "0.9rem" }}>Build and test with sandbox organizations that auto-clear every 24 hours, plus manual instant reset options.</p>
        </div>
      </div>
    </main>
  );
}
