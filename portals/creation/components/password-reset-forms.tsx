"use client";

import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

const inputStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #d5d5d5",
  borderRadius: 8, fontSize: 16, background: "#fff",
};

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("youndicreation@gmail.com");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      if (result.error) throw new Error(result.error.message || "Unable to request a reset email.");
      setMessage("If this administrator account is eligible, a password-reset email has been sent. Check your inbox and spam folder.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send the reset email. Please try again.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} style={{ display: "grid", gap: 14, marginTop: 24 }}>
    <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
      Administrator email
      <input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} style={inputStyle} />
    </label>
    {message && <p role="status" style={{ color: "#18794e", fontSize: 14, lineHeight: 1.5 }}>{message}</p>}
    {error && <p role="alert" style={{ color: "#b42318", fontSize: 14 }}>{error}</p>}
    <button disabled={busy} style={{ padding: 14, border: 0, borderRadius: 8, background: "#171717", color: "#fff", fontWeight: 700 }}>
      {busy ? "Sending secure email…" : "Send password-reset email"}
    </button>
  </form>;
}

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setError("");
    if (password !== confirm) { setError("The passwords do not match."); return; }
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) { setError("This reset link is missing its security token. Request a new reset email."); return; }
    setBusy(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error(result.error.message || "The reset link may have expired.");
      setMessage("Your administrator password has been set. You can now sign in securely.");
      setPassword(""); setConfirm("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to reset the password. Request a new email and try again.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} style={{ display: "grid", gap: 14, marginTop: 24 }}>
    <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
      New password
      <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} style={inputStyle} />
    </label>
    <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
      Confirm new password
      <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} style={inputStyle} />
    </label>
    {message && <p role="status" style={{ color: "#18794e", fontSize: 14, lineHeight: 1.5 }}>{message}</p>}
    {error && <p role="alert" style={{ color: "#b42318", fontSize: 14 }}>{error}</p>}
    <button disabled={busy} style={{ padding: 14, border: 0, borderRadius: 8, background: "#171717", color: "#fff", fontWeight: 700 }}>
      {busy ? "Saving password…" : "Set administrator password"}
    </button>
  </form>;
}
