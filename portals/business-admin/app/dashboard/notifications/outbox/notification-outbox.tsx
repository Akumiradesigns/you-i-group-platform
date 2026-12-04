"use client";

import { useEffect, useState } from "react";

type Notice = { id: string; eventType: string; recipientNumber: string; status: string; attempts: number; lastError: string; createdAt: string; businessName: string };

export default function NotificationOutbox({ business }: { business?: string }) {
  const [items, setItems] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const url = business ? `/api/group/notification-outbox?business=${encodeURIComponent(business)}` : "/api/group/notification-outbox";
    fetch(url, { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load the queue.");
      if (active) setItems(data.notifications || []);
    }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load the queue."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [business]);

  return <main style={{ maxWidth: 1000, margin: "0 auto", padding: "28px 18px 60px" }}>
    <a href="/dashboard" style={{ color: "#555", fontSize: 14 }}>← Group overview</a>
    <p style={{ color: "#777", letterSpacing: 1.6, fontSize: 11, fontWeight: 700, margin: "24px 0 8px" }}>NOTIFICATION MONITORING</p>
    <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Customer notification queue</h1>
    <p style={{ color: "#666", lineHeight: 1.6, marginTop: 0 }}>This page shows alerts saved when customer service requests are submitted. It does not send messages or incur messaging charges.</p>
    <div style={{ background: "#f6f6f3", border: "1px solid #e5e5df", borderRadius: 10, padding: 14, margin: "18px 0" }}>
      <strong>WhatsApp sending is not connected.</strong> Entries remain queued until a provider is configured and approved. No automatic retry or send action is enabled.
    </div>
    {loading && <p>Loading notification records…</p>}
    {error && <p role="alert" style={{ color: "#9b241c" }}>{error}</p>}
    {!loading && !error && !items.length && <p>No notification records are currently available for this workspace.</p>}
    <section style={{ display: "grid", gap: 12 }}>
      {items.map((item) => <article key={item.id} style={{ border: "1px solid #e5e5df", borderRadius: 12, padding: 16, background: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <strong>{item.businessName}</strong>
          <span style={{ color: "#8a5b16", background: "#fff7e8", borderRadius: 18, padding: "4px 9px", fontSize: 11 }}>{item.status.replaceAll("_", " ")}</span>
        </div>
        <p style={{ margin: "10px 0 5px", fontSize: 13 }}>{item.eventType.replaceAll("_", " ")}</p>
        <p style={{ margin: "5px 0", color: "#666", fontSize: 12 }}>Recipient: {item.recipientNumber || "Not configured"} · Attempts: {item.attempts}</p>
        <p style={{ margin: "5px 0 0", color: "#888", fontSize: 12 }}>{new Date(item.createdAt).toLocaleString()}</p>
        {item.lastError && <p style={{ color: "#9b241c", fontSize: 12, marginBottom: 0 }}>Last error: {item.lastError}</p>}
      </article>)}
    </section>
  </main>;
}
