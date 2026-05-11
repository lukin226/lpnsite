import { useMemo, useState } from "react";
import "./MaintenanceGate.css";

export default function MaintenanceGate({ onUnlock }) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const apiBase = useMemo(
    () => (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, ""),
    []
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    const value = password.trim();
    if (!value) {
      setError("Enter the access password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${apiBase}/site-access/unlock`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: value }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Access denied");
      }

      sessionStorage.setItem("lpn_site_access", "granted");
      onUnlock?.();
    } catch (err) {
      setError(err.message || "Access denied");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="gate-page">
      <div className="gate-background">
        <div className="gate-noise" />
        <div className="gate-grid" />
        <div className="gate-orb gate-orb-left" />
        <div className="gate-orb gate-orb-right" />
        <div className="gate-orb gate-orb-bottom" />

        <span className="gate-particle gate-particle-1" />
        <span className="gate-particle gate-particle-2" />
        <span className="gate-particle gate-particle-3" />
        <span className="gate-particle gate-particle-4" />
        <span className="gate-particle gate-particle-5" />
      </div>

      <main className="gate-shell">
        <section className="gate-card">
          <div className="gate-card-shine" />

          <div className="gate-logo-wrap">
            <div className="gate-logo-glow" />
            <img src="/lpn-logo.png" alt="LPN" className="gate-logo" />
          </div>

          <div className="gate-badge">PRIVATE ACCESS</div>

          <h1 className="gate-title">Restricted preview access</h1>
          <p className="gate-subtitle">
            The website is available only for selected users during technical works.
            Enter the password to unlock the full LPN website on this device.
          </p>

          <form className="gate-form" onSubmit={handleSubmit}>
            <label className="gate-input-wrap">
              <span className="gate-input-label">Access password</span>
              <input
                type="password"
                className="gate-input"
                placeholder="Enter password"
                autoComplete="off"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            <button
              type="submit"
              className="gate-button"
              disabled={loading || !password.trim()}
            >
              <span className="gate-button-text">
                {loading ? "CHECKING ACCESS..." : "ENTER WEBSITE"}
              </span>
            </button>

            {error ? <div className="gate-error">{error}</div> : null}
          </form>

          <div className="gate-note">
            Access remains open only in the browser where the correct password was entered.
          </div>
        </section>
      </main>

      <footer className="gate-footer">WEBSITE ALMOST HERE</footer>
    </div>
  );
}
