"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";

type Account = { id: string; name: string; email: string; phone: string };
type Confirmation = { reference: string; business: string; totalKobo: string; status: string; paymentMethod?: string; paymentExpiresAt?: string | null };
type PaymentOptions = { bankTransfer: { enabled: boolean; bankName?: string; accountName?: string; accountNumber?: string }; flutterwave: { enabled: boolean } };

export default function CheckoutPage() {
  const { items, removeItem, refreshAvailability } = useCart();
  const [businessSlug, setBusinessSlug] = useState("");
  const [account, setAccount] = useState<Account | null>(null);
  const [scopeReady, setScopeReady] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [paymentOptions, setPaymentOptions] = useState<PaymentOptions | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [checkoutStartedAt, setCheckoutStartedAt] = useState<number | null>(null);
  const [clockNow, setClockNow] = useState(Date.now());
  const [paymentReported, setPaymentReported] = useState(false);
  const [paymentExpired, setPaymentExpired] = useState(false);
  const [reportingPayment, setReportingPayment] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setBusinessSlug(params.get("business") || "");
    setScopeReady(true);
    fetch("/api/customer/me", { cache: "no-store" }).then(async response => {
      if (!response.ok) return null;
      const data = await response.json();
      return data.account as Account;
    }).then(profile => {
      if (profile) {
        setAccount(profile);
        setName(profile.name);
        setEmail(profile.email);
        setPhone(profile.phone);
      }
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!businessSlug) return;
    const key = `you-i-checkout-started:${businessSlug}`;
    const stored = window.localStorage.getItem(key);
    const parsed = stored ? Number(stored) : NaN;
    const startedAt = Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now();
    if (!Number.isFinite(parsed) || parsed <= 0) window.localStorage.setItem(key, String(startedAt));
    setCheckoutStartedAt(startedAt);
  }, [businessSlug]);

  useEffect(() => {
    if (!checkoutStartedAt || paymentReported) return;
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [checkoutStartedAt, paymentReported]);

  useEffect(() => {
    if (!businessSlug) return;
    fetch(`/api/payment-options?business=${encodeURIComponent(businessSlug)}`, { cache: "no-store" }).then(async response => {
      if (!response.ok) return null;
      return await response.json() as { methods: PaymentOptions };
    }).then(data => {
      const methods = data?.methods || null;
      setPaymentOptions(methods);
      if (methods?.bankTransfer.enabled) setPaymentMethod("bank-transfer");
    }).catch(() => setPaymentOptions(null));
  }, [businessSlug]);

  const visibleItems = useMemo(() => items.filter(item => item.businessSlug === businessSlug), [items, businessSlug]);
  const hasUnavailableProducts = visibleItems.some(item => item.itemType === "product" && item.availabilityStatus !== "AVAILABLE");
  const totalKobo = useMemo(() => visibleItems.reduce((sum, item) => sum + BigInt(item.priceKobo) * BigInt(item.quantity), BigInt(0)), [visibleItems]);
  const businessName = visibleItems[0]?.businessName || businessSlug.split("-").map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
  const paymentDeadline = confirmation?.paymentExpiresAt ? new Date(confirmation.paymentExpiresAt).getTime() : checkoutStartedAt !== null ? checkoutStartedAt + 30 * 60 * 1000 : null;
  const secondsRemaining = paymentDeadline === null || paymentReported ? 0 : Math.max(0, Math.ceil((paymentDeadline - clockNow) / 1000));
  const formatCountdown = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hasUnavailableProducts) {
      setError("Some items are no longer available in the selected quantities. Return to your cart to review stock.");
      await refreshAvailability(true);
      return;
    }
    if (paymentMethod === "bank-transfer" && secondsRemaining <= 0) {
      setError("Your 30-minute checkout window has expired. Return to your cart and begin a new checkout.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          deliveryAddress,
          paymentMethod,
          checkoutStartedAt,
          orders: [{
            businessSlug,
            items: visibleItems.map(item => ({
              itemType: item.itemType,
              itemId: item.itemId,
              variantId: item.variantId || null,
              quantity: item.quantity
            }))
          }]
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not submit your order.");
      const createdOrder = Array.isArray(data.orders) ? data.orders[0] : null;
      if (!createdOrder) throw new Error("The order was not returned. Please check your order history before trying again.");
      setConfirmation({
        reference: createdOrder.reference,
        business: createdOrder.businessName,
        totalKobo: createdOrder.totalKobo,
        status: "PENDING_PAYMENT",
        paymentMethod: createdOrder.paymentMethod || paymentMethod,
        paymentExpiresAt: createdOrder.paymentExpiresAt || (paymentMethod === "bank-transfer" && checkoutStartedAt ? new Date(checkoutStartedAt + 30 * 60 * 1000).toISOString() : null)
      });
      window.localStorage.removeItem(`you-i-checkout-started:${businessSlug}`);
      visibleItems.forEach(item => removeItem(item.key));
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not submit your order.");
      void refreshAvailability(true);
    } finally {
      setLoading(false);
    }
  }

  async function reportPaymentMade() {
    if (!confirmation || reportingPayment || paymentReported) return;
    setReportingPayment(true);
    setError("");
    try {
      const response = await fetch("/api/orders/payment-reported", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference: confirmation.reference, customerPhone: phone, action: "reported" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to report your payment.");
      setPaymentReported(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to report your payment.");
    } finally {
      setReportingPayment(false);
    }
  }

  useEffect(() => {
    if (!confirmation || confirmation.paymentMethod !== "bank-transfer" || paymentReported || secondsRemaining > 0 || paymentExpired) return;
    setPaymentExpired(true);
    fetch("/api/orders/payment-reported", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: confirmation.reference, customerPhone: phone, action: "expire" })
    }).catch(() => undefined);
  }, [confirmation, paymentReported, secondsRemaining, paymentExpired, phone]);

  const fieldStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: 14, border: "1px solid #cfc5b7", background: "#fff", color: "#292720", font: "inherit" };
  const labelStyle: React.CSSProperties = { display: "grid", gap: 7, fontSize: 13, fontWeight: 600 };
  const formatMoney = (value: string) => "₦" + (Number(value) / 100).toLocaleString("en-NG", { maximumFractionDigits: 0 });

  // Capture checkout contact details so a single reminder can be sent if the
  // customer leaves before submitting the order. No order is created here.
  useEffect(() => {
    if (!scopeReady || confirmation || !businessSlug || visibleItems.length === 0) return;
    const normalizedEmail = email.trim().toLowerCase();
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      fetch("/api/checkout-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          businessSlug,
          customerName: name.trim(),
          customerEmail: normalizedEmail,
          customerPhone: phone.trim(),
          deliveryAddress: deliveryAddress.trim()
        })
      }).catch(() => undefined);
    }, 1200);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [scopeReady, confirmation, businessSlug, name, email, phone, deliveryAddress, visibleItems.length]);

  return <main style={{ minHeight: "100svh", background: "#f7f4ee", color: "#25231f" }}>
    <header className="checkout-page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "22px clamp(20px,5vw,72px)", borderBottom: "1px solid #e6dfd4" }}>
      <Link href="/" style={{ color: "inherit", textDecoration: "none", fontWeight: 700, letterSpacing: ".08em" }}>YOU &amp; I GROUP</Link>
      <Link href="/cart" style={{ color: "inherit" }}>Return to cart</Link>
    </header>
    <section style={{ maxWidth: 980, margin: "0 auto", padding: "clamp(36px,7vw,72px) 22px" }}>
      {confirmation ? <>
        <p style={{ color: "#9a7845", letterSpacing: ".16em", fontSize: 11, fontWeight: 700 }}>ORDER RECEIVED</p>
        <h1 style={{ font: "400 clamp(38px,6vw,58px)/1.08 Georgia,serif", margin: "12px 0 18px" }}>Thank you. We have your order.</h1>
        <section style={{ background: "#fffdf9", border: "1px solid #e6dfd4", padding: "clamp(22px,4vw,34px)", maxWidth: 650 }}>
          <p style={{ color: "#9a7845", fontSize: 11, letterSpacing: ".12em", fontWeight: 700 }}>ORDER REFERENCE</p>
          <h2 style={{ font: "400 28px Georgia,serif", margin: "8px 0 18px" }}>{confirmation.reference}</h2>
          <p><strong>{confirmation.business}</strong></p>
          <p>Order total: <strong>{formatMoney(confirmation.totalKobo)}</strong></p>
          <p>Status: <strong>Awaiting payment confirmation</strong></p>
          {confirmation.paymentMethod === "bank-transfer" && <div style={{ margin: "18px 0", padding: 16, background: "#f7f4ee", border: "1px solid #e6dfd4" }}>
            {!paymentReported && !paymentExpired ? <><p style={{ margin: "0 0 8px", fontSize: 13, color: "#68635b" }}>Complete your transfer within</p><p style={{ margin: "0 0 14px", font: "500 32px Georgia,serif", color: secondsRemaining <= 300 ? "#a33b2d" : "#292720" }}>{formatCountdown(secondsRemaining)}</p><button type="button" onClick={reportPaymentMade} disabled={reportingPayment || secondsRemaining <= 0} style={{ padding: "13px 18px", border: 0, background: reportingPayment || secondsRemaining <= 0 ? "#aaa49a" : "#292720", color: "#fff", cursor: reportingPayment || secondsRemaining <= 0 ? "not-allowed" : "pointer", font: "inherit" }}>{reportingPayment ? "Sending…" : "I have made payment"}</button></> : paymentReported ? <p style={{ margin: 0, lineHeight: 1.6 }}>Your payment report has been received. The business will verify the transfer and update your order. The countdown has stopped.</p> : <p style={{ margin: 0, lineHeight: 1.6, color: "#a33b2d" }}>The 30-minute payment window has expired. If you already transferred the money, contact the business directly.</p>}
          </div>}

          {confirmation.paymentMethod === "bank-transfer" && paymentOptions?.bankTransfer.enabled ? <div style={{ marginTop: 18, padding: 18, background: "#f7f4ee", border: "1px solid #e6dfd4" }}><h3 style={{ marginTop: 0 }}>Bank transfer details</h3><p><strong>Bank:</strong> {paymentOptions.bankTransfer.bankName}</p><p><strong>Account name:</strong> {paymentOptions.bankTransfer.accountName}</p><p><strong>Account number:</strong> {paymentOptions.bankTransfer.accountNumber}</p><p style={{ color: "#68635b", lineHeight: 1.7, marginBottom: 0 }}>Use your order reference as the transfer narration. Your order remains awaiting payment confirmation until the business verifies the transfer. Do not send payment to any other account.</p></div> : <p style={{ color: "#68635b", lineHeight: 1.7 }}>The business will contact you to confirm payment and delivery arrangements. Any delivery charge will be confirmed before fulfilment.</p>}
          <Link href="/customer" style={{ display: "inline-block", marginTop: 12, color: "#8a6938" }}>Track your order →</Link>
          {account && <p><Link href="/customer/account" style={{ color: "#8a6938" }}>View your account and order history →</Link></p>}
        </section>
      </> : <>
        <p style={{ color: "#9a7845", letterSpacing: ".16em", fontSize: 11, fontWeight: 700 }}>SECURE ORDER DETAILS</p>
        <h1 style={{ font: "400 clamp(38px,6vw,58px)/1.08 Georgia,serif", margin: "12px 0 12px" }}>Complete your order.</h1>
        <p style={{ color: "#68635b", lineHeight: 1.7, maxWidth: 650 }}>You can place an order with your shared account or continue as a guest. No online payment is collected at this stage.</p>
        {!scopeReady ? <p>Loading checkout…</p> : !businessSlug || visibleItems.length === 0 ? <section style={{ background: "#fffdf9", padding: 24, border: "1px solid #e6dfd4" }}><p>Your selected items are not in this checkout.</p><Link href="/cart" style={{ color: "#8a6938" }}>Return to cart →</Link></section> : <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))", gap: 22, alignItems: "start", marginTop: 28, width: "100%", minWidth: 0 }}>
            <form onSubmit={submitOrder} style={{ background: "#fffdf9", border: "1px solid #e6dfd4", padding: "clamp(20px,4vw,30px)", display: "grid", gap: 17, width: "100%", minWidth: 0, boxSizing: "border-box" }}>
              <h2 style={{ font: "400 27px Georgia,serif", margin: 0 }}>Your details</h2>
              {account ? <div style={{ padding: 16, background: "#f7f4ee", lineHeight: 1.7 }}><strong>{account.name}</strong><br />{account.email}<br />{account.phone}<p style={{ margin: "8px 0 0", fontSize: 13, color: "#68635b" }}>Your shared group account will be linked to this order.</p></div> : <>
                <label style={labelStyle}>Full name<input required value={name} onChange={e => setName(e.target.value)} style={fieldStyle} autoComplete="name" /></label>
                <label style={labelStyle}>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} style={fieldStyle} autoComplete="email" /></label>
                <label style={labelStyle}>Phone number<input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} style={fieldStyle} autoComplete="tel" /></label>
                <p style={{ margin: 0, fontSize: 13, color: "#68635b" }}>Guest checkout is available. <Link href="/customer/login" style={{ color: "#8a6938" }}>Sign in instead</Link></p>
              </>}
              <label style={labelStyle}>Delivery address<textarea required value={deliveryAddress} onChange={e => setDeliveryAddress(e.target.value)} rows={4} style={{ ...fieldStyle, resize: "vertical" }} placeholder="House number, street, area, city and state" autoComplete="street-address" /></label>
              {paymentOptions?.bankTransfer.enabled && paymentMethod === "bank-transfer" && <p style={{ margin: 0, padding: "12px 14px", background: "#f7f4ee", border: "1px solid #e6dfd4", fontSize: 13, color: "#68635b" }}>Bank-transfer payment window: <strong style={{ color: secondsRemaining <= 300 ? "#a33b2d" : "#292720" }}>{formatCountdown(secondsRemaining)}</strong> remaining from the time you entered checkout.</p>}
              {paymentOptions?.bankTransfer.enabled && <section style={{ border: "1px solid #e6dfd4", padding: 16, background: "#f7f4ee" }}><h3 style={{ margin: "0 0 12px", font: "400 20px Georgia,serif" }}>Payment method</h3><label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}><input type="radio" name="paymentMethod" value="bank-transfer" checked={paymentMethod === "bank-transfer"} onChange={() => setPaymentMethod("bank-transfer")} /> Bank transfer</label><p style={{ color: "#68635b", fontSize: 12, lineHeight: 1.6, marginBottom: 0 }}>The business’s bank details and transfer instructions will appear after you place your order. Payment is only confirmed after the business verifies receipt.</p></section>}

              {error && <p role="alert" style={{ color: "#a33b2d", margin: 0 }}>{error}</p>}
              {hasUnavailableProducts && <p role="alert" style={{ color: "#a33b2d", lineHeight: 1.5, margin: 0 }}>Please return to your cart and update or remove unavailable items before placing the order.</p>}
              <button disabled={loading || hasUnavailableProducts || (paymentMethod === "bank-transfer" && secondsRemaining <= 0)} style={{ padding: 16, border: 0, background: loading || hasUnavailableProducts || (paymentMethod === "bank-transfer" && secondsRemaining <= 0) ? "#aaa49a" : "#292720", color: "#fff", cursor: loading || hasUnavailableProducts || (paymentMethod === "bank-transfer" && secondsRemaining <= 0) ? "not-allowed" : "pointer", font: "inherit" }}>{loading ? "Submitting order…" : "Place order"}</button>
              <small style={{ color: "#777064", lineHeight: 1.5 }}>Placing this order does not charge your card. The business will confirm payment and delivery arrangements with you.</small>
            </form>
            <aside style={{ background: "#fffdf9", border: "1px solid #e6dfd4", padding: 24, width: "100%", minWidth: 0, boxSizing: "border-box" }}>
              <p style={{ color: "#9a7845", fontSize: 11, letterSpacing: ".14em", fontWeight: 700 }}>{businessName.toUpperCase()}</p>
              <h2 style={{ font: "400 25px Georgia,serif", margin: "8px 0 18px" }}>Order summary</h2>
              {visibleItems.map(item => <div key={item.key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px solid #eee8df", fontSize: 14 }}><span>{item.name} × {item.quantity}{item.itemType === "product" && item.availabilityStatus !== "AVAILABLE" && <small style={{ display: "block", color: item.availabilityStatus === "OUT_OF_STOCK" || item.availabilityStatus === "UNAVAILABLE" ? "#a33b2d" : "#8a5a18", marginTop: 5 }}>{item.availabilityStatus === "OUT_OF_STOCK" ? "Out of stock" : item.availabilityStatus === "INSUFFICIENT_STOCK" ? `Only ${item.maxQuantity} available` : item.availabilityStatus === "UNAVAILABLE" ? "No longer available" : item.availabilityStatus === "CHECK_FAILED" ? "Stock check failed" : "Checking stock…"}</small>}</span><strong>₦{(Number(item.priceKobo) * item.quantity / 100).toLocaleString("en-NG")}</strong></div>)}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, paddingTop: 18 }}><span>Subtotal</span><strong>{formatMoney(totalKobo.toString())}</strong></div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 10, color: "#68635b", fontSize: 13 }}><span>Delivery</span><span>Confirmed by business</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 18, paddingTop: 16, borderTop: "1px solid #dcd3c7", fontSize: 18 }}><strong>Order total</strong><strong>{formatMoney(totalKobo.toString())}</strong></div>
            </aside>
          </div>
        </>}
      </>}
    </section>
  </main>;
}
