"use client";

import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function VerifyEmailPage() {
  const [email, setEmail] = useState("youndicreation@gmail.com");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setMessage(""); setError("");
    try {
      const result = await authClient.emailOtp.verifyEmail({ email: email.trim(), otp: otp.trim() });
      if (result.error) throw new Error(result.error.message || "Email verification failed.");
      setMessage("Your email address has been verified. You can now return to the administrator sign-in page.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to verify this code. Please request a new one.");
    } finally { setBusy(false); }
  }

  async function resend() {
    setBusy(true); setMessage(""); setError("");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email: email.trim(), type: "email-verification" });
      if (result.error) throw new Error(result.error.message || "Unable to send a new verification code.");
      setMessage("A new verification code has been requested. Check your inbox and spam folder.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to send a verification code.");
    } finally { setBusy(false); }
  }

  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ width: "100%", maxWidth: 440, background: "#fff", padding: 32, borderRadius: 16, boxShadow: "0 12px 40px rgba(0,0,0,.06)" }}>
        <p style={{ fontSize: 12, letterSpacing: 2, color: "#777", fontWeight: 700 }}>PRIVATE ADMINISTRATION</p>
        <h1 style={{ fontSize: 26, marginBottom: 8 }}>Verify your email address</h1>
        <p style={{ color: "#666", lineHeight: 1.5 }}>Enter the six-digit verification code sent to your administrator email.</p>
        <form onSubmit={verify} style={{ display: "grid", gap: 14, marginTop: 24 }}>
          <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
            Administrator email
            <input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} style={fieldStyle} />
          </label>
          <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
            Verification code
            <input inputMode="numeric" autoComplete="one-time-code" required minLength={6} maxLength={6} value={otp} onChange={e => setOtp(e.target.value.replace(/\\D/g, "").slice(0, 6))} style={fieldStyle} />
          </label>
          {message ? <p role="status" style={{ color: "#18794e", fontSize: 14, lineHeight: 1.5 }}>{message}</p> : null}
          {error ? <p role="alert" style={{ color: "#b42318", fontSize: 14 }}>{error}</p> : null}
          <button disabled={busy} style={buttonStyle}>{busy ? "Verifying…" : "Verify email"}</button>
        </form>
        <button type="button" disabled={busy} onClick={resend} style={{ ...buttonStyle, marginTop: 10, background: "#eee", color: "#171717" }}>Send a new code</button>
        <p style={{ marginTop: 20, fontSize: 13 }}><a href="/auth/sign-in">Back to sign in</a></p>
      </section>
    </main>
  );
}

const fieldStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #d5d5d5", borderRadius: 8, fontSize: 16, background: "#fff" };
const buttonStyle: React.CSSProperties = { width: "100%", padding: 14, border: 0, borderRadius: 8, background: "#171717", color: "#fff", fontWeight: 700, cursor: "pointer" };
