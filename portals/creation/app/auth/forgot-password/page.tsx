import { AuthView } from "@neondatabase/auth/react/ui";

export default function ForgotPasswordPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ width: "100%", maxWidth: 440, background: "#fff", padding: 32, borderRadius: 16, boxShadow: "0 12px 40px rgba(0,0,0,.06)" }}>
        <p style={{ fontSize: 12, letterSpacing: 2, color: "#777", fontWeight: 700 }}>PRIVATE ADMINISTRATION</p>
        <h1 style={{ fontSize: 26, marginBottom: 8 }}>Set administrator password</h1>
        <p style={{ color: "#666", lineHeight: 1.5 }}>Enter your existing administrator email. We will send a secure password-reset email if the account is eligible.</p>
        <AuthView pathname="forgot-password" />
        <p style={{ marginTop: 20, fontSize: 13 }}><a href="/auth/sign-in">Back to sign in</a></p>
      </section>
    </main>
  );
}
