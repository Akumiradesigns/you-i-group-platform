"use client";

import { useEffect, useState } from "react";

type Order = {
  id: string; reference: string; customerName: string; customerPhone: string;
  deliveryAddress: string; status: string; subtotalKobo: string; deliveryKobo: string;
  totalKobo: string; createdAt: string; updatedAt: string; reservedQuantity: number; businessSlug: string;
  businessName: string; items: { name: string; sku: string; quantity: number; unitPriceKobo: string; lineTotalKobo: string }[];
};
const statuses = ["PENDING_PAYMENT", "PROCESSING", "DISPATCHED", "DELIVERED", "CANCELLED", "REFUND_PENDING", "REFUNDED"];
const label = (value: string) => value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
const money = (value: string) => "₦" + (Number(value || 0) / 100).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function GroupOrdersManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [publishUpdates, setPublishUpdates] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  async function load() {
    const response = await fetch("/api/group/orders", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load orders.");
    setOrders(data.orders || []);
    setDrafts(Object.fromEntries((data.orders || []).map((order: Order) => [order.id, order.status])));
  }
  useEffect(() => {
    let active = true;
    fetch("/api/group/orders", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load orders.");
      if (active) {
        setOrders(data.orders || []);
        setDrafts(Object.fromEntries((data.orders || []).map((order: Order) => [order.id, order.status])));
      }
    }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load orders."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function update(order: Order) {
    setSaving(order.id); setError(""); setMessage("");
    try {
      const response = await fetch("/api/group/orders", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessSlug: order.businessSlug, reference: order.reference, status: drafts[order.id], note: notes[order.id] || "", visibleToCustomer: publishUpdates[order.id] !== false })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update order.");
      setOrders((current) => current.map((item) => item.id === order.id ? { ...item, status: data.order.status, reservedQuantity: data.reservationReleased || data.stockDeducted ? 0 : item.reservedQuantity } : item));
      setNotes((current) => ({ ...current, [order.id]: "" }));
      setMessage(`Order ${order.reference} updated to ${label(data.order.status)}.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update order."); }
    finally { setSaving(""); }
  }
  return <main style={{ maxWidth: 1120, margin: "0 auto", padding: "28px 18px 60px" }}>
    <a href="/dashboard" style={{ color: "#555", fontSize: 13, textDecoration: "none" }}>← Group overview</a>
    <header style={{ margin: "22px 0 24px" }}>
      <p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>GROUP CUSTOMER OPERATIONS</p>
      <h1 style={{ fontSize: 30, margin: "0 0 8px" }}>Customer orders</h1>
      <p style={{ color: "#666", margin: 0 }}>View and update orders for the businesses this login is authorised to manage.</p>
    </header>
    {error && <p role="alert" style={{ background: "#fff0ef", color: "#9e2820", padding: 12, borderRadius: 8 }}>{error}</p>}
    {message && <p role="status" style={{ background: "#eef7ef", color: "#236b38", padding: 12, borderRadius: 8 }}>{message}</p>}
    {loading ? <p>Loading orders…</p> : orders.length === 0 ? <p style={{ padding: 20, background: "#f7f7f4", borderRadius: 10 }}>No customer orders have been submitted yet.</p> :
      <section style={{ display: "grid", gap: 14 }}>
        {orders.map((order) => <article key={order.id} style={{ border: "1px solid #e5e5df", borderRadius: 12, padding: 18, background: "#fff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
            <div><p style={{ color: "#777", fontSize: 11, fontWeight: 700, letterSpacing: 1.2, margin: "0 0 5px" }}>{order.businessName}</p><h2 style={{ fontSize: 18, margin: 0 }}>{order.reference}</h2><p style={{ color: "#777", fontSize: 12, margin: "6px 0 0" }}>{new Date(order.createdAt).toLocaleString("en-NG")}</p></div>
            <strong>{money(order.totalKobo)}</strong>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, marginTop: 16 }}>
            <div><strong style={{ fontSize: 13 }}>Customer</strong><p style={{ margin: "5px 0" }}>{order.customerName}</p><p style={{ margin: "5px 0" }}>{order.customerPhone}</p></div>
            <div><strong style={{ fontSize: 13 }}>Delivery address</strong><p style={{ margin: "5px 0", lineHeight: 1.5 }}>{order.deliveryAddress || "Not provided"}</p></div>
          </div>
          <div style={{ marginTop: 14 }}><strong style={{ fontSize: 13 }}>Order items</strong><ul style={{ margin: "7px 0", paddingLeft: 20 }}>{order.items.map((item, index) => <li key={item.sku + index} style={{ margin: "5px 0" }}>{item.name} × {item.quantity} — {money(item.lineTotalKobo)}</li>)}</ul></div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", borderTop: "1px solid #eee", paddingTop: 14, marginTop: 14 }}>
            <span style={{ fontSize: 13 }}>Current status: <strong>{label(order.status)}</strong></span>{order.reservedQuantity > 0 && <span style={{ fontSize: 12, color: "#8a5a13" }}>Stock reserved: {order.reservedQuantity} unit(s)</span>}
            <select aria-label={`Status for ${order.reference}`} value={drafts[order.id] || order.status} onChange={(event) => setDrafts((current) => ({ ...current, [order.id]: event.target.value }))} style={{ padding: 10, border: "1px solid #ccc", borderRadius: 7, background: "#fff" }}>
              {order.status === "PAID" && <option value="PAID" disabled>Paid · verified</option>}{statuses.map((status) => <option key={status} value={status}>{label(status)}</option>)}
            </select>
            <button type="button" disabled={saving === order.id || (drafts[order.id] === order.status && !(notes[order.id] || "").trim())} onClick={() => update(order)} style={{ padding: "10px 14px", background: "#171717", color: "#fff", border: 0, borderRadius: 7, fontWeight: 700 }}>{saving === order.id ? "Saving…" : "Update order"}</button>          </div>
          <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
            <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>Progress note (optional)<textarea rows={2} maxLength={2000} value={notes[order.id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [order.id]: event.target.value }))} placeholder="Add a customer update or an internal note…" style={{ width: "100%", boxSizing: "border-box", padding: 10, border: "1px solid #ccc", borderRadius: 7 }} /></label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}><input type="checkbox" checked={publishUpdates[order.id] !== false} onChange={(event) => setPublishUpdates((current) => ({ ...current, [order.id]: event.target.checked }))} /> Show this note in customer order tracking</label>
          </div>
        </article>)}
      </section>}
    <p style={{ color: "#777", fontSize: 12, lineHeight: 1.6, marginTop: 20 }}>Order requests do not collect online payment. Available stock is reserved when an order is accepted by checkout. Confirm payment before moving an order into processing. Cancelling an unpaid order releases its reserved stock automatically; confirming it as paid converts the reservation into a sale and deducts physical stock.</p>
  </main>;
}
