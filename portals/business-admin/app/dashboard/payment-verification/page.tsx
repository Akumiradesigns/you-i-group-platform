"use client";
import { useEffect, useState } from "react";
type Line = { name: string; quantity: number; lineTotalKobo: string };
type Order = { id: string; reference: string; customerName: string; customerEmail: string | null; customerPhone: string; totalKobo: string; currency: string; createdAt: string; paymentExpiresAt?: string | null; paymentReportedAt?: string | null; items: Line[] };
const money = (v: string) => "₦" + (Number(v) / 100).toLocaleString("en-NG", { maximumFractionDigits: 2 });

export default function PaymentVerificationPage() {
  const [businessSlug, setBusinessSlug] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [businessName, setBusinessName] = useState("Business");
  const [references, setReferences] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load(slug: string) {
    const response = await fetch("/api/payment-verification?business=" + encodeURIComponent(slug), { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load pending transfers.");
    setOrders(data.orders || []); setBusinessName(data.businessName || "Business");
  }

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("business") || "";
    setBusinessSlug(slug);
    if (!slug) { setError("Open Payment verification from the relevant business workspace."); setLoading(false); return; }
    load(slug).catch(e => setError(e instanceof Error ? e.message : "Unable to load transfers.")).finally(() => setLoading(false));
  }, []);

  async function verify(order: Order) {
    const accepted = window.confirm("Have you checked this business’s bank account and confirmed that the full amount of " + money(order.totalKobo) + " was received for order " + order.reference + "? Only continue after confirming the actual bank credit.");
    if (!accepted) return;
    setBusy(order.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/payment-verification", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: order.id, bankReference: references[order.id] || "", businessSlug }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to verify transfer.");
      setNotice(data.message || "Transfer verified."); await load(businessSlug);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to verify transfer."); }
    finally { setBusy(""); }
  }

  const field: React.CSSProperties = { width: "100%", maxWidth: 420, padding: 11, border: "1px solid #d8d8d2", borderRadius: 8, font: "inherit", boxSizing: "border-box" };
  return <main style={{ maxWidth: 1050, margin: "0 auto", padding: "30px 18px 60px", color: "#20201d" }}>
    <a href={businessSlug ? "/dashboard?business=" + encodeURIComponent(businessSlug) : "/dashboard"} style={{ color: "#555", fontSize: 13, textDecoration: "none" }}>← Back to business workspace</a>
    <header style={{ margin: "22px 0 24px" }}><p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700 }}>{businessName.toUpperCase()} · FINANCE</p><h1 style={{ fontSize: 30, margin: "0 0 8px" }}>Verify bank transfers</h1><p style={{ color: "#666", lineHeight: 1.6, maxWidth: 760 }}>Review the pending order, check the actual bank account balance and confirm that the full amount has cleared before marking it paid. A customer’s screenshot or transfer promise is not proof of receipt.</p></header>
    <div style={{ border: "1px solid #e6d8b8", background: "#fffaf0", padding: 14, borderRadius: 9, marginBottom: 18, fontSize: 13, lineHeight: 1.6 }}><strong>Important:</strong> This action records an administrator’s manual bank verification. It does not check the bank automatically. Confirm the funds in the correct business account first.</div>
    {error && <p role="alert" style={{ color: "#a32121", background: "#fff0ef", padding: 12, borderRadius: 8 }}>{error}</p>}
    {notice && <p role="status" style={{ color: "#23623a", background: "#eef7ef", padding: 12, borderRadius: 8 }}>{notice}</p>}
    {loading ? <p>Loading pending transfers…</p> : !businessSlug ? null : orders.length === 0 ? <div style={{ padding: 24, border: "1px solid #e5e5df", borderRadius: 10, color: "#666" }}>There are no pending bank transfers for this business.</div> : <div style={{ display: "grid", gap: 14 }}>{orders.map(order => <article key={order.id} style={{ border: "1px solid #e5e5df", borderRadius: 11, padding: 18, background: "#fff" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><div><strong style={{ fontSize: 17 }}>{order.reference}</strong><p style={{ margin: "5px 0", color: "#777", fontSize: 12 }}>{new Date(order.createdAt).toLocaleString("en-NG")} · {order.paymentReportedAt ? "Customer reports transfer made · awaiting verification" : "Awaiting customer transfer"}</p>{order.paymentExpiresAt && <p style={{ margin: "4px 0", color: "#777", fontSize: 12 }}>Payment deadline: {new Date(order.paymentExpiresAt).toLocaleString("en-NG")}</p> }</div><strong style={{ fontSize: 20 }}>{money(order.totalKobo)}</strong></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, margin: "14px 0", fontSize: 13 }}><div><b>Customer</b><p>{order.customerName}</p></div><div><b>Phone</b><p>{order.customerPhone}</p></div><div><b>Email</b><p>{order.customerEmail || "Not supplied"}</p></div></div>
      <div style={{ borderTop: "1px solid #eee", paddingTop: 9 }}>{order.items.map((item, index) => <p key={index} style={{ margin: "5px 0", fontSize: 13 }}>{item.name} × {item.quantity} <strong>{money(item.lineTotalKobo)}</strong></p>)}</div>
      <label style={{ display: "grid", gap: 7, marginTop: 14, fontSize: 12, fontWeight: 700 }}>Bank transaction reference (optional)<input value={references[order.id] || ""} onChange={e => setReferences(current => ({ ...current, [order.id]: e.target.value }))} placeholder="Enter the bank statement reference" style={field} /></label>
      <button disabled={busy === order.id || (!!order.paymentExpiresAt && !order.paymentReportedAt)} onClick={() => verify(order)} style={{ marginTop: 14, border: 0, borderRadius: 8, padding: "12px 16px", background: busy === order.id || (!!order.paymentExpiresAt && !order.paymentReportedAt) ? "#aaa" : "#20201d", color: "#fff", font: "inherit", cursor: busy === order.id ? "wait" : "pointer" }}>{busy === order.id ? "Verifying…" : order.paymentExpiresAt && !order.paymentReportedAt ? "Awaiting customer payment report" : "Confirm funds received"}</button>
    </article>)}</div>}
  </main>;
}
