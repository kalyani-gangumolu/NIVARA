import { Brand } from "../components/Brand";
import { ArrowRight, UserRound, HeartHandshake, Mail, LockKeyhole } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import { ApiError, errorMessage } from "../api/client";

export function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "register") {
        await register(fullName, email, password);
        setMode("login");
        setError("Account created. Sign in below.");
      } else {
        await login(email, password);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError("That email or password is not right.");
      } else if (err instanceof ApiError && err.status === 0) {
        setError("Could not reach the NIVARA server. Check your connection.");
      } else {
        setError(errorMessage(err, "Something went wrong. Please try again."));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="welcome">
      <section className="welcome-art">
        <Brand />
        <p>A familiar space for memories,<br />mental engagement and daily care.</p>
        <img src="/veranda.png" alt="" />
      </section>
      <form className="card auth-card" onSubmit={handleSubmit}>
        <nav className="role-picker" aria-label="Choose login">
          <a href="/" aria-current="page"><HeartHandshake />Caregiver login</a>
          <a href="/me"><UserRound />Patient login</a>
        </nav>
        <h1 className="greeting">
          {mode === "login" ? "Welcome back" : "Create account"}
        </h1>
        <p className="subtitle" style={{ marginBottom: "var(--space-5)" }}>
          {mode === "login" ? "Sign in to your caregiver dashboard." : "Set up your caregiver profile to get started."}
        </p>

        {mode === "register" && (
          <div className="field">
            <label htmlFor="fullName">Your name</label>
            <input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email address</label>
            <Mail aria-hidden="true" />
          <input id="email" autoComplete="email" placeholder="you@example.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
            <LockKeyhole aria-hidden="true" />
          <input
            id="password" placeholder="Enter your password" autoComplete={mode === "login" ? "current-password" : "new-password"}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </div>

        {error && (
          <p role="alert" className="status-pill warning" style={{ marginBottom: "var(--space-4)" }}>
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} <ArrowRight size={20} />
        </button>
        <button
          type="button"
          className="btn btn-block"
          style={{ marginTop: "var(--space-3)", background: "transparent", border: "none" }}
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? "New caregiver? Create an account" : "Already have an account? Sign in"}
        </button>
      </form>
    </main>
  );
}
