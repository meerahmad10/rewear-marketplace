import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus, ShoppingBag, Store } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Buyer");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role
      });

      if (res?.user) {
        if (res.user.role === "Seller") {
          navigate("/seller/dashboard");
        } else {
          navigate("/buyer/dashboard");
        }
      }
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: "3.5rem", paddingBottom: "3rem" }}>
      <div style={{
        maxWidth: "480px",
        margin: "0 auto",
        background: "var(--bg-card)",
        padding: "2.5rem 2rem",
        borderRadius: "var(--radius-lg)",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-sm)"
      }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: "52px",
            height: "52px",
            borderRadius: "50%",
            background: "var(--color-primary-light)",
            color: "var(--color-primary)",
            marginBottom: "1rem"
          }}>
            <UserPlus size={26} />
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "1.75rem", fontWeight: 700 }}>
            Join ReWear
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Choose how you want to participate in circular fashion.
          </p>
        </div>

        {error && <ErrorMessage message={error} />}

        <form onSubmit={handleSubmit}>
          {/* Role Selection Tabs */}
          <div className="form-group" style={{ marginBottom: "1.5rem" }}>
            <label className="form-label">I want to:</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <button
                type="button"
                onClick={() => setRole("Buyer")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "1rem",
                  borderRadius: "var(--radius-md)",
                  border: `2px solid ${role === "Buyer" ? "var(--color-primary)" : "var(--border-color)"}`,
                  background: role === "Buyer" ? "var(--color-primary-light)" : "var(--bg-card)",
                  color: role === "Buyer" ? "var(--color-primary)" : "var(--text-main)",
                  cursor: "pointer",
                  transition: "all var(--transition-fast)"
                }}
              >
                <ShoppingBag size={22} style={{ marginBottom: "0.35rem" }} />
                <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>Buy Clothes</span>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  Browse & shop items
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole("Seller")}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: "1rem",
                  borderRadius: "var(--radius-md)",
                  border: `2px solid ${role === "Seller" ? "var(--color-primary)" : "var(--border-color)"}`,
                  background: role === "Seller" ? "var(--color-primary-light)" : "var(--bg-card)",
                  color: role === "Seller" ? "var(--color-primary)" : "var(--text-main)",
                  cursor: "pointer",
                  transition: "all var(--transition-fast)"
                }}
              >
                <Store size={22} style={{ marginBottom: "0.35rem" }} />
                <span style={{ fontWeight: 700, fontSize: "0.95rem" }}>Sell Clothes</span>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  List & sell your items
                </span>
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Maya Lin"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address *</label>
            <input
              type="email"
              className="form-input"
              placeholder="e.g. maya@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password * (min. 6 characters)</label>
            <input
              type="password"
              className="form-input"
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn btn-primary btn-block btn-lg"
            style={{ marginTop: "1.5rem" }}
          >
            {submitting ? "Creating Account..." : `Register as ${role}`}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "1.75rem", fontSize: "0.9rem", color: "var(--text-muted)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--color-primary)", fontWeight: 600 }}>
            Log in here
          </Link>
        </div>
      </div>
    </div>
  );
}
