"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function CustomerRegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/customer/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We couldn't create your account.");
      router.replace("/customer/account");
    } catch (e) { setError(e instanceof Error ? e.message : "Registration failed."); }
    finally { setBusy(false); }
  }
  const field = { width: "100%", padding: "14px 15px", border: "1px solid #d8d0c4", background: "#fff", color: "#25231f", outlineColor: "#9a7845", boxSizing: "border-box" as const };
  return <main style={{ minHeight: "100svh", background: "#f7f4ee", color: "#25231f", padding: "28px 20px" }}>
    <header style={{ maxWidth: 1080, margin: "0 auto" }}><Link href="/" style={{ color: "inherit", textDecoration: "none", letterSpacing: ".1em", fontWeight: 700 }}>YOU &amp; I GROUP</Link></header>
    <section style={{ maxWidth: 500, margin: "7vh auto", background: "#fffdf9", border: "1px solid #e6dfd4", padding: "clamp(24px, 6vw, 42px)" }}>
      <p style={{ color: "#9a7845", letterSpacing: ".16em", fontSize: 11, fontWeight: 700 }}>ONE ACCOUNT. THE ENTIRE GROUP.</p>
      <h1 style={{ font: "400 clamp(34px, 6vw, 46px)/1.1 Georgia,serif", margin: "12px 0" }}>Create your account</h1>
      <p style={{ color: "#68635b", lineHeight: 1.65 }}>Use one secure customer account to keep your activity across YOU &amp; I Group businesses together.</p>
      <form onSubmit={submit} style={{ display: "grid", gap: 15, marginTop: 26 }}>
        <label style={{ display: "grid", gap: 7, fontSize: 13 }}>Full name<input required autoComplete="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} style={field}/></label>
        <label style={{ display: "grid", gap: 7, fontSize: 13 }}>Email address<input required type="email" autoComplete="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} style={field}/></label>
        <label style={{ display: "grid", gap: 7, fontSize: 13 }}>Phone number<input required type="tel" autoComplete="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} style={field}/></label>
        <label style={{ display: "grid", gap: 7, fontSize: 13 }}>Password<input required type="password" minLength={10} autoComplete="new-password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} style={field}/><small style={{color:"#777064"}}>Use at least 10 characters.</small></label>
        {error && <p role="alert" style={{ color: "#a33b2d", margin: 0 }}>{error}</p>}
        <button disabled={busy} style={{ padding: 16, border: 0, background: "#292720", color: "white", cursor: busy ? "wait" : "pointer" }}>{busy ? "Creating account…" : "Create account"}</button>
      </form>
      <p style={{ marginTop: 22, color: "#68635b", fontSize: 14 }}>Already registered? <Link href="/customer/login" style={{ color: "#8a6938" }}>Sign in</Link></p>
    </section>
  </main>;
}
