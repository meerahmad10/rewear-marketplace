import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

const QUICK_ACCOUNTS = [
  { label: "Buyer (Hamza)", email: "hamza@rewear.pk", pass: "demo123" },
  { label: "Seller (Mir)", email: "mir@rewear.pk", pass: "demo123" },
  { label: "Admin", email: "admin@rewear.pk", pass: "demo123" }
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const from = location.state?.from?.pathname || null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await login({ email, password });
      if (res?.user) {
        if (from) {
          navigate(from, { replace: true });
        } else if (res.user.role === "Admin") {
          navigate("/admin/dashboard");
        } else if (res.user.role === "Seller") {
          navigate("/seller/dashboard");
        } else {
          navigate("/buyer/dashboard");
        }
      }
    } catch (err) {
      setError(err.message || "Failed to log in. Please check your credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: "3.5rem", paddingBottom: "3rem" }}>
      <div
        style={{
          maxWidth: "460px",
          margin: "0 auto",
          background: "var(--bg-card)",
          padding: "2.5rem 2rem",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border-color)",
          boxShadow: "var(--shadow-sm)"
        }}
      >
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "52px",
              height: "52px",
              borderRadius: "50%",
              background: "var(--color-primary-light)",
              color: "var(--color-primary)",
              marginBottom: "1rem"
            }}
          >
            <LogIn size={26} />
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.75rem", fontWeight: 700 }}>
            Welcome Back
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Log in to manage your listings, saved items, and wardrobe orders.
          </p>
        </div>

        {error && <ErrorMessage message={error} />}

        {/* Quick Fill Buttons */}
        <div
          style={{
            background: "var(--bg-secondary)",
            padding: "0.75rem",
            borderRadius: "var(--radius-md)",
            marginBottom: "1.25rem",
            border: "1px solid var(--border-color)"
          }}
        >
          <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", fontWeight: 700, marginBottom: "0.45rem" }}>
            QUICK FILL ACCOUNT:
          </div>
          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
            {QUICK_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="btn btn-secondary btn-sm"
                style={{ fontSize: "0.74rem", padding: "0.25rem 0.6rem" }}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="e.g. mir@rewear.pk or hamza@rewear.pk"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary btn-block btn-lg"
            style={{ marginTop: "1.5rem" }}
          >
            {submitting ? "Signing in..." : "Log In"}
          </button>
        </form>

        <div
          style={{
            textAlign: "center",
            marginTop: "1.75rem",
            fontSize: "0.9rem",
            color: "var(--text-muted)"
          }}
        >
          Don't have an account yet?{" "}
          <Link to="/register" style={{ color: "var(--color-primary)", fontWeight: 600 }}>
            Create one here
          </Link>
        </div>
      </div>
    </div>
  );
}
