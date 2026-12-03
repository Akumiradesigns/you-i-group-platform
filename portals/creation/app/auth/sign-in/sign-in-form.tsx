"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        setError("Sign-in failed. Check your details or contact the portal administrator.");
        return;
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 14, marginTop: 24 }}>
      <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
        Administrator email
        <input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} style={fieldStyle} />
      </label>
      <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
        Password
        <input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} style={fieldStyle} />
      </label>
      {error ? <p role="alert" style={{ color: "#b42318", fontSize: 13 }}>{error}</p> : null}
      <button disabled={busy} style={{ padding: 14, border: 0, borderRadius: 8, background: "#171717", color: "#fff", fontWeight: 700, cursor: busy ? "wait" : "pointer" }}>
        {busy ? "Signing in…" : "Sign in securely"}
      </button>
      <a href="/auth/forgot-password" style={{ color: "#333", fontSize: 13, textDecoration: "underline", textAlign: "center" }}>Forgot password? Set your administrator password</a>
      <p style={{ color: "#777", fontSize: 12, lineHeight: 1.5 }}>Account registration is disabled. Only accounts provisioned by an administrator can sign in.</p>
    </form>
  );
}

const fieldStyle: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #d5d5d5",
  borderRadius: 8, fontSize: 16, background: "#fff",
};
