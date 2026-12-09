"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart-provider";

type TrackingResult = {
  type: "order" | "service";
  reference: string;
  status: string;
  createdAt: string;
  business: string;
  total?: string;
  serviceName?: string;
  updates?: { id: string; status: string; note: string | null; createdAt: string }[];
  customerPhone?: string;
  paymentMethod?: string | null;
  paymentExpiresAt?: string | null;
  paymentReportedAt?: string | null;
};

const statusLabel: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Payment confirmed",
  PROCESSING: "Processing",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUND_PENDING: "Refund in progress",
  REFUNDED: "Refunded",
  ENQUIRY: "Enquiry received",
  INSPECTION_SCHEDULED: "Inspection scheduled",
  INSPECTED: "Inspection completed",
  QUOTED: "Quotation prepared",
  AWAITING_APPROVAL: "Awaiting your approval",
  APPROVED: "Approved",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed"
};

export default function CustomerPortalPage() {
  const { count } = useCart();
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [clockNow, setClockNow] = useState(Date.now());
  const [paymentActionBusy, setPaymentActionBusy] = useState(false);
  const [paymentActionError, setPaymentActionError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderReference = params.get("reference");
    if (orderReference) setReference(orderReference);
  }, []);

  useEffect(() => {
    if (!result || result.type !== "order" || result.status !== "PENDING_PAYMENT" || !result.paymentExpiresAt || result.paymentReportedAt) return;
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [result]);

  const paymentSecondsRemaining = result?.paymentExpiresAt && !result.paymentReportedAt
    ? Math.max(0, Math.ceil((new Date(result.paymentExpiresAt).getTime() - clockNow) / 1000))
    : 0;
  const formatCountdown = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  async function reportPaymentMade() {
    if (!result || result.type !== "order" || !result.customerPhone || paymentActionBusy) return;
    setPaymentActionBusy(true); setPaymentActionError("");
    try {
      const response = await fetch("/api/orders/payment-reported", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: result.reference, customerPhone: result.customerPhone, action: "reported" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to report your payment.");
      setResult(current => current ? { ...current, paymentReportedAt: new Date().toISOString() } : current);
    } catch (err) {
      setPaymentActionError(err instanceof Error ? err.message : "Unable to report your payment.");
    } finally {
      setPaymentActionBusy(false);
    }
  }

  useEffect(() => {
    if (!result || result.type !== "order" || result.status !== "PENDING_PAYMENT" || !result.paymentExpiresAt || result.paymentReportedAt || paymentSecondsRemaining > 0 || paymentActionBusy) return;
    setPaymentActionBusy(true);
    fetch("/api/orders/payment-reported", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: result.reference, customerPhone: result.customerPhone || phone, action: "expire" })
    }).then(async response => {
      if (response.status === 410) {
        setResult(current => current ? { ...current, status: "CANCELLED" } : current);
      } else if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setPaymentActionError(data.error || "Unable to refresh the payment deadline.");
      }
    }).catch(() => setPaymentActionError("Unable to refresh the payment deadline.")).finally(() => setPaymentActionBusy(false));
  }, [result, paymentSecondsRemaining, paymentActionBusy, phone]);

  async function track(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/customer/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, phone })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We couldn't find that record.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tracking is temporarily unavailable.");
    } finally { setLoading(false); }
  }

  const panel: React.CSSProperties = { background: "#fffdf9", border: "1px solid #e6dfd4", padding: 24, color: "#292720", textDecoration: "none", display: "block" };
  return (
    <main style={{ minHeight: "100svh", background: "#f7f4ee", color: "#25231f" }}>
      <header style={{ position: "relative", top: "auto", left: "auto", right: "auto", zIndex: 1, height: "auto", minHeight: 78, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, padding: "18px clamp(20px, 5vw, 72px)", background: "#f7f4ee", color: "#25231f", borderBottom: "1px solid #e6dfd4", boxSizing: "border-box" }}>
        <Link href="/" style={{ color: "inherit", textDecoration: "none", fontWeight: 700, letterSpacing: ".08em" }}>YOU &amp; I GROUP</Link>
        <nav style={{ display: "flex", gap: 18, alignItems: "center" }}><Link href="/" style={{ color: "inherit" }}>Home</Link><Link href="/cart" style={{ color: "inherit" }}>Cart ({count})</Link></nav>
      </header>
      <section style={{ maxWidth: 1080, margin: "0 auto", padding: "clamp(38px, 7vw, 76px) 22px 80px" }}>
        <p style={{ color: "#9a7845", letterSpacing: ".18em", fontSize: 12, fontWeight: 700 }}>YOUR PERSONAL SPACE</p>
        <h1 style={{ fontFamily: "Georgia, serif", fontSize: "clamp(36px, 6vw, 60px)", lineHeight: 1.08, fontWeight: 400, margin: "14px 0" }}>Customer Portal</h1>
        <p style={{ maxWidth: 650, fontSize: 16, lineHeight: 1.7, color: "#68635b" }}>View your orders, check delivery progress, manage your cart and keep your favourite items in one place.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 14, marginTop: 32 }}>
          <a href="#track-order" style={panel}><strong>Track My Orders</strong><p style={{ color: "#68635b", lineHeight: 1.5 }}>Check the latest status of an order or service request.</p><span>Track an order →</span></a>
          <Link href="/cart" style={panel}><strong>My Cart</strong><p style={{ color: "#68635b", lineHeight: 1.5 }}>{count} item(s) currently saved in your cart on this device.</p><span>View cart →</span></Link>
          <Link href="/wishlist" style={panel}><strong>My Wishlist</strong><p style={{ color: "#68635b", lineHeight: 1.5 }}>Keep products you love together for later.</p><span>View wishlist →</span></Link>
          <Link href="/customer/account" style={panel}><strong>My Account</strong><p style={{ color: "#68635b", lineHeight: 1.5 }}>Sign in to your shared YOU &amp; I Group account or view your profile.</p><span>Open my account →</span></Link>
        </div>
        <section id="track-order" style={{ marginTop: 42, background: "#fffdf9", border: "1px solid #e6dfd4", padding: "clamp(22px, 4vw, 36px)" }}>
          <h2 style={{ fontFamily: "Georgia, serif", fontSize: 30, fontWeight: 400, margin: "0 0 8px" }}>Track an order or service request</h2>
          <p style={{ color: "#68635b", lineHeight: 1.6 }}>Enter the reference number you received and the phone number used when placing the order or request.</p>
          <form onSubmit={track} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: 14, marginTop: 20 }}>
            <label style={{ display: "grid", gap: 7, fontSize: 13, fontWeight: 600 }}>Reference number<input required value={reference} onChange={e=>setReference(e.target.value)} placeholder="e.g. YI-..." style={{ padding: 14, border: "1px solid #cfc5b7", background: "#fff", color: "#292720", minWidth: 0 }} /></label>
            <label style={{ display: "grid", gap: 7, fontSize: 13, fontWeight: 600 }}>Phone number<input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone used for the order" style={{ padding: 14, border: "1px solid #cfc5b7", background: "#fff", color: "#292720", minWidth: 0 }} /></label>
            <button disabled={loading} style={{ alignSelf: "end", padding: 15, border: 0, background: "#292720", color: "#fff", cursor: loading ? "wait" : "pointer" }}>{loading ? "Checking..." : "Track now"}</button>
          </form>
          {error && <p role="alert" style={{ color: "#a33b2d", marginTop: 16 }}>{error}</p>}
          {result && <div style={{ marginTop: 22, padding: 20, background: "#f7f4ee", border: "1px solid #e6dfd4" }}>
            <p style={{ color: "#9a7845", fontSize: 12, fontWeight: 700, letterSpacing: ".12em" }}>{result.type === "order" ? "ORDER UPDATE" : "SERVICE REQUEST UPDATE"}</p>
            <h3 style={{ margin: "8px 0" }}>{result.reference}</h3>
            <p><strong>{result.business}</strong></p>
            <p>Status: <strong>{statusLabel[result.status] || result.status.replaceAll("_", " ")}</strong></p>
            {result.serviceName && <p>Service: {result.serviceName}</p>}
            {result.total && <p>Total: ₦{(Number(result.total) / 100).toLocaleString("en-NG")}</p>}
            {result.type === "order" && result.paymentMethod === "bank-transfer" && result.status === "PENDING_PAYMENT" && <div style={{ marginTop: 16, padding: 16, background: "#fffdf9", border: "1px solid #e6dfd4" }}>
              {result.paymentReportedAt ? <p style={{ margin: 0, lineHeight: 1.6 }}>Your payment report has been received. The business will verify the transfer and update your order.</p> : paymentSecondsRemaining > 0 ? <>
                <p style={{ margin: "0 0 6px", color: "#68635b", fontSize: 13 }}>Bank-transfer payment window</p>
                <p style={{ margin: "0 0 12px", font: "500 28px Georgia,serif", color: paymentSecondsRemaining <= 300 ? "#a33b2d" : "#292720" }}>{formatCountdown(paymentSecondsRemaining)} remaining</p>
                <button type="button" onClick={reportPaymentMade} disabled={paymentActionBusy} style={{ padding: "12px 16px", border: 0, background: paymentActionBusy ? "#aaa49a" : "#292720", color: "#fff", font: "inherit", cursor: paymentActionBusy ? "wait" : "pointer" }}>{paymentActionBusy ? "Sending…" : "I have made payment"}</button>
              </> : <p style={{ margin: 0, color: "#a33b2d", lineHeight: 1.6 }}>The 30-minute payment window has expired. If you already transferred the money, contact the business directly.</p>}
              {paymentActionError && <p role="alert" style={{ color: "#a33b2d", margin: "12px 0 0" }}>{paymentActionError}</p>}
            </div>}

            <small style={{ color: "#68635b" }}>Last record date: {new Date(result.createdAt).toLocaleString("en-NG")}</small>
            {result.updates?.length ? <div style={{ marginTop: 18, borderTop: "1px solid #e6dfd4", paddingTop: 14 }}>
              <p style={{ color: "#9a7845", fontSize: 11, fontWeight: 700, letterSpacing: ".12em" }}>ORDER UPDATES</p>
              {result.updates.map(update => <div key={update.id} style={{ borderLeft: "2px solid #c7b18d", paddingLeft: 12, margin: "12px 0" }}>
                <strong>{statusLabel[update.status] || update.status.replaceAll("_", " ")}</strong>
                {update.note && <p style={{ color: "#68635b", lineHeight: 1.55, margin: "5px 0" }}>{update.note}</p>}
                <small style={{ color: "#777064" }}>{new Date(update.createdAt).toLocaleString("en-NG")}</small>
              </div>)}
            </div> : null}
          </div>}
        </section>
        <p style={{ marginTop: 28, color: "#777064", fontSize: 13 }}>To shop or book a service, return to the homepage and choose the relevant business section.</p>
      </section>
      <footer style={{ borderTop: "1px solid #e6dfd4", padding: 24, textAlign: "center", color: "#777064", fontSize: 13 }}>YOU &amp; I GROUP OF COMPANIES · Customer Portal</footer>
    </main>
  );
}
