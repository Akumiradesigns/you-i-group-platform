"use client";
import { useEffect, useState } from "react";

type Settings = { businessSlug: string; businessName: string; bankTransferEnabled: boolean; bankName: string; bankAccountName: string; bankAccountNumber: string; flutterwaveEnabled: boolean };
const empty: Settings = { businessSlug: "", businessName: "Your business", bankTransferEnabled: false, bankName: "", bankAccountName: "", bankAccountNumber: "", flutterwaveEnabled: false };

export default function PaymentSettingsPage() {
  const [settings, setSettings] = useState<Settings>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("business") || "";
    if (!slug) { setError("Open Payment settings from the relevant business workspace."); setLoading(false); return; }
    fetch("/api/payment-settings?business=" + encodeURIComponent(slug), { cache: "no-store" })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to load payment settings."); setSettings({ ...empty, ...data }); })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load payment settings."))
      .finally(() => setLoading(false));
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/payment-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to save settings.");
      setMessage(data.message || "Settings saved.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save settings."); }
    finally { setSaving(false); }
  }

  const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: 12, border: "1px solid #d8d8d2", borderRadius: 8, font: "inherit", background: "#fff" };
  return <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 18px 60px", color: "#222" }}>
    <a href={settings.businessSlug ? "/dashboard?business=" + encodeURIComponent(settings.businessSlug) : "/dashboard"} style={{ color: "#555", textDecoration: "none", fontSize: 13 }}>← Back to business workspace</a>
    <header style={{ margin: "24px 0" }}><p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700 }}>BUSINESS FINANCE</p><h1 style={{ fontSize: 30, margin: "8px 0" }}>Payment settings</h1><p style={{ color: "#666" }}>Configure the transfer destination for {settings.businessName}. These settings are isolated to this business.</p></header>
    {loading ? <p>Loading settings…</p> : error && !settings.businessSlug ? <p role="alert" style={{ color: "#a32121" }}>{error}</p> : <form onSubmit={save} style={{ display: "grid", gap: 18, maxWidth: 620 }}>
      <section style={{ border: "1px solid #e5e5df", borderRadius: 12, padding: 20, background: "#fff" }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Bank transfer</h2>
        <p style={{ color: "#666", fontSize: 13, lineHeight: 1.6 }}>Enter this business’s dedicated bank account. Customers will only see these details when bank transfer is enabled and the checkout update is deployed.</p>
        {([["Bank name","bankName"],["Account name","bankAccountName"],["10-digit account number","bankAccountNumber"]] as const).map(([label,key]) => <label key={key} style={{ display: "grid", gap: 7, marginTop: 14, fontSize: 13, fontWeight: 600 }}>{label}<input required={settings.bankTransferEnabled} inputMode={key === "bankAccountNumber" ? "numeric" : "text"} maxLength={key === "bankAccountNumber" ? 10 : undefined} value={settings[key]} onChange={event => setSettings(current => ({ ...current, [key]: event.target.value }))} style={field} /></label>)}
        <label style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 18, fontSize: 14 }}><input type="checkbox" checked={settings.bankTransferEnabled} onChange={event => setSettings(current => ({ ...current, bankTransferEnabled: event.target.checked }))} /> Enable bank transfer for this business</label>
      </section>
      <section style={{ border: "1px solid #e5e5df", borderRadius: 12, padding: 20, background: "#fff" }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Flutterwave</h2>
        <p style={{ color: "#666", fontSize: 13, lineHeight: 1.6 }}>Flutterwave activation remains locked until the full website is built and tested. Each business will use its own gateway account and server-side credentials.</p>
        <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 0 }}>Status: {settings.flutterwaveEnabled ? "Enabled in stored settings" : "Not enabled"}</p>
      </section>
      {error && <p role="alert" style={{ color: "#a32121" }}>{error}</p>}
      {message && <p role="status" style={{ color: "#23623a" }}>{message}</p>}
      <button disabled={saving} style={{ border: 0, borderRadius: 8, padding: 14, background: "#222", color: "#fff", font: "inherit", cursor: saving ? "wait" : "pointer" }}>{saving ? "Saving…" : "Save payment settings"}</button>
    </form>}
  </main>;
}
