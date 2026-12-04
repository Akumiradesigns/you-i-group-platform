"use client";

import { useEffect, useState } from "react";

type Business = { id: string; slug: string; name: string; whatsappNumber: string; connectionStatus: string };

export default function NotificationSettings() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/group/whatsapp-settings", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load settings.");
        if (active) setBusinesses(data.businesses || []);
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load settings."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function save(business: Business) {
    setSaving(business.id); setMessage(""); setError("");
    try {
      const response = await fetch("/api/group/whatsapp-settings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessId: business.id, whatsappNumber: business.whatsappNumber }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save this number.");
      setMessage(`${business.name}: recipient number saved. Sending remains disconnected.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save this number.");
    } finally { setSaving(""); }
  }

  return <main style={{ maxWidth: 900, margin: "0 auto", padding: "28px 18px 60px" }}>
    <a href="/dashboard" style={{ color: "#555", fontSize: 14 }}>← Group overview</a>
    <p style={{ color: "#777", letterSpacing: 1.6, fontSize: 11, fontWeight: 700, margin: "24px 0 8px" }}>GROUP OWNER SETTINGS</p>
    <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Business WhatsApp recipients</h1>
    <p style={{ color: "#666", lineHeight: 1.6, marginTop: 0 }}>Set the WhatsApp number that should receive new customer order and service-request alerts for each business. These numbers are saved separately.</p>
    <p style={{ margin: "14px 0" }}><a href="/dashboard/notifications/outbox" style={{ color: "#333", fontWeight: 700 }}>View customer notification queue →</a></p>
    <div role="note" style={{ background: "#f6f6f3", border: "1px solid #e5e5df", borderRadius: 10, padding: 15, margin: "18px 0 22px", lineHeight: 1.6 }}>
      <strong>Important:</strong> Saving a number does not connect WhatsApp or send messages. No provider is connected, and no messaging charges will be incurred from this settings page.
    </div>
    {loading && <p>Loading business settings…</p>}
    {error && <p role="alert" style={{ color: "#9b241c" }}>{error}</p>}
    {message && <p role="status" style={{ color: "#25633a" }}>{message}</p>}
    <section style={{ display: "grid", gap: 14 }}>
      {businesses.map((business) => <article key={business.id} style={{ border: "1px solid #e5e5df", borderRadius: 12, padding: 18, background: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ fontSize: 17, margin: 0 }}>{business.name}</h2>
          <span style={{ fontSize: 11, color: "#8a5b16", background: "#fff7e8", padding: "5px 8px", borderRadius: 20 }}>Not connected</span>
        </div>
        <label htmlFor={`wa-${business.id}`} style={{ display: "block", fontSize: 13, fontWeight: 600, margin: "16px 0 7px" }}>WhatsApp notification number</label>
        <input id={`wa-${business.id}`} value={business.whatsappNumber} onChange={(event) => setBusinesses((current) => current.map((item) => item.id === business.id ? { ...item, whatsappNumber: event.target.value } : item))} placeholder="+2348012345678" inputMode="tel" style={{ width: "100%", boxSizing: "border-box", border: "1px solid #ccc", borderRadius: 8, padding: "12px 13px", fontSize: 16 }} />
        <p style={{ color: "#777", fontSize: 12, margin: "7px 0 13px" }}>Use an international format such as +2348012345678. Nigerian numbers beginning with 0 are also accepted.</p>
        <button type="button" onClick={() => save(business)} disabled={saving === business.id} style={{ background: "#171717", color: "#fff", border: 0, borderRadius: 8, padding: "10px 15px", fontWeight: 700, cursor: "pointer", opacity: saving === business.id ? 0.6 : 1 }}>{saving === business.id ? "Saving…" : "Save recipient number"}</button>
      </article>)}
    </section>
  </main>;
}
