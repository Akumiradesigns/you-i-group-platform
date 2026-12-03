import SignInForm from "./sign-in-form";

export default function SignInPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ width: "100%", maxWidth: 420, background: "#fff", padding: 32, borderRadius: 16, boxShadow: "0 12px 40px rgba(0,0,0,.06)" }}>
        <p style={{ fontSize: 12, letterSpacing: 2, color: "#777", fontWeight: 700 }}>PRIVATE ADMINISTRATION</p>
        <h1 style={{ fontSize: 28, marginBottom: 8 }}>You &amp; I Creation</h1>
        <p style={{ color: "#666", lineHeight: 1.5 }}>Authorised team members only. Access is monitored and restricted.</p>
        <SignInForm />
      </section>
    </main>
  );
}
