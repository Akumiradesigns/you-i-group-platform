"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";

type Account = { id: string; name: string; email: string; phone: string };
type Confirmation = { reference: string; business: string; totalKobo: string; status: string; paymentMethod?: string };
type PaymentOptions = { bankTransfer: { enabled: boolean; bankName?: string; accountName?: string; accountNumber?: string }; flutterwave: { enabled: boolean } };

export default function CheckoutPage() {
  const { items, removeItem } = useCart();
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
  const totalKobo = useMemo(() => visibleItems.reduce((sum, item) => sum + BigInt(item.priceKobo) * BigInt(item.quantity), BigInt(0)), [visibleItems]);
  const businessName = visibleItems[0]?.businessName || businessSlug.split("-").map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessSlug,
          items: visibleItems.map(item => ({
            itemType: item.itemType,
            productId: item.itemId,
            variantId: item.variantId || null,
            quantity: item.quantity
          })),
          name, email, phone, deliveryAddress, paymentMethod
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not submit your order.");
      setConfirmation({ ...(data as Confirmation), paymentMethod });
      visibleItems.forEach(item => removeItem(item.key));
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not submit your order.");
    } finally {
      setLoading(false);
    }
  }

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
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "22px clamp(20px,5vw,72px)", borderBottom: "1px solid #e6dfd4" }}>
      <Link href="/" style={{ color: "inherit", textDecoration: "none", fontWeight: 700, letterSpacing: ".08em" }}>YOU &amp; I GROUP</Link>
      <Link href="/cart" style={{ color: "inherit" }}>Return to cart</Link>
    </header>
    <section style={{ maxWidth: 980, margin: "0 auto", padding: "clamp(36px,7vw,72px) 22px" }}>
      {confirmation ? <>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <p style={{ color: "#9a7845", letterSpacing: ".18em", fontSize: 11, fontWeight: 700, margin: "0 0 12px" }}>ORDER RECEIVED</p>
          <h1 style={{ font: "400 clamp(36px,6vw,54px)/1.08 Georgia,serif", margin: "0 0 12px" }}>Thank you for your order.</h1>
          <p style={{ color: "#68635b", lineHeight: 1.7, margin: "0 0 28px", maxWidth: 560 }}>Your order has been placed successfully. Please review the details below and keep your order number for reference.</p>
          <section style={{ background: "#fffdf9", border: "1px solid #e6dfd4", padding: "clamp(22px,5vw,38px)", boxShadow: "0 12px 34px rgba(40,32,20,.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 18, paddingBottom: 24, borderBottom: "1px solid #e9e2d8" }}>
              <div>
                <p style={{ color: "#777064", fontSize: 11, letterSpacing: ".14em", fontWeight: 700, margin: "0 0 8px" }}>ORDER NUMBER</p>
                <h2 style={{ font: "600 clamp(22px,4vw,29px)/1.2 Georgia,serif", letterSpacing: ".025em", margin: 0, overflowWrap: "anywhere" }}>{confirmation.reference}</h2>
              </div>
              <span style={{ display: "inline-flex", alignItems: "center", padding: "8px 12px", background: "#f4eee2", color: "#785d32", fontSize: 12, fontWeight: 600, borderRadius: 2 }}>Awaiting payment</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,190px),1fr))", gap: 18, padding: "22px 0 24px", borderBottom: "1px solid #e9e2d8" }}>
              <div><p style={{ color: "#777064", fontSize: 11, letterSpacing: ".1em", margin: "0 0 7px" }}>BUSINESS</p><p style={{ fontWeight: 650, margin: 0, lineHeight: 1.5 }}>{confirmation.business}</p></div>
              <div><p style={{ color: "#777064", fontSize: 11, letterSpacing: ".1em", margin: "0 0 7px" }}>ORDER TOTAL</p><p style={{ font: "600 23px Georgia,serif", margin: 0 }}>{formatMoney(confirmation.totalKobo)}</p></div>
              <div><p style={{ color: "#777064", fontSize: 11, letterSpacing: ".1em", margin: "0 0 7px" }}>PAYMENT STATUS</p><p style={{ fontWeight: 600, margin: 0 }}>Awaiting verification</p></div>
            </div>
            {confirmation.paymentMethod === "bank-transfer" && paymentOptions?.bankTransfer.enabled ? <section style={{ marginTop: 24, padding: "clamp(18px,4vw,26px)", background: "#f7f4ee", border: "1px solid #e6dfd4" }}>
              <p style={{ color: "#9a7845", fontSize: 10, letterSpacing: ".16em", fontWeight: 700, margin: "0 0 8px" }}>PAYMENT INSTRUCTIONS</p>
              <h3 style={{ font: "400 27px Georgia,serif", margin: "0 0 8px" }}>Bank transfer details</h3>
              <p style={{ color: "#68635b", fontSize: 14, lineHeight: 1.65, margin: "0 0 20px" }}>Please transfer the order total to this business account. Use your order number as the payment narration.</p>
              <div style={{ display: "grid", gap: 15, background: "#fffdf9", padding: "18px clamp(15px,3vw,22px)", border: "1px solid #ebe4da" }}>
                <div><p style={{ color: "#777064", fontSize: 10, letterSpacing: ".12em", margin: "0 0 5px" }}>BANK</p><p style={{ fontWeight: 650, margin: 0 }}>{paymentOptions.bankTransfer.bankName}</p></div>
                <div><p style={{ color: "#777064", fontSize: 10, letterSpacing: ".12em", margin: "0 0 5px" }}>ACCOUNT NAME</p><p style={{ fontWeight: 650, margin: 0, overflowWrap: "anywhere" }}>{paymentOptions.bankTransfer.accountName}</p></div>
                <div><p style={{ color: "#777064", fontSize: 10, letterSpacing: ".12em", margin: "0 0 5px" }}>ACCOUNT NUMBER</p><p style={{ font: "600 25px/1.2 Georgia,serif", letterSpacing: ".08em", margin: 0 }}>{paymentOptions.bankTransfer.accountNumber}</p></div>
                <div style={{ paddingTop: 13, borderTop: "1px solid #e9e2d8" }}><p style={{ color: "#777064", fontSize: 10, letterSpacing: ".12em", margin: "0 0 5px" }}>PAYMENT NARRATION</p><p style={{ fontWeight: 650, margin: 0, overflowWrap: "anywhere" }}>{confirmation.reference}</p></div>
              </div>
              <p style={{ color: "#68635b", fontSize: 13, lineHeight: 1.7, margin: "17px 0 0" }}>Your order will remain awaiting payment verification until {confirmation.business} confirms receipt. For your security, please do not transfer funds to any other account.</p>
            </section> : <p style={{ color: "#68635b", lineHeight: 1.7, marginTop: 22 }}>The business will contact you to confirm payment and delivery arrangements. Any delivery charge will be confirmed before fulfilment.</p>}
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 18, marginTop: 26, paddingTop: 22, borderTop: "1px solid #e9e2d8" }}>
              <Link href="/customer" style={{ display: "inline-flex", justifyContent: "center", padding: "13px 19px", background: "#292720", color: "#fff", textDecoration: "none", fontSize: 13, fontWeight: 600 }}>Track your order</Link>
              {account && <Link href="/customer/account" style={{ color: "#8a6938", textDecoration: "none", fontSize: 13, fontWeight: 600 }}>View account and order history</Link>}
            </div>
          </section>
        </div>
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
              {paymentOptions?.bankTransfer.enabled && <section style={{ border: "1px solid #e6dfd4", padding: 16, background: "#f7f4ee" }}><h3 style={{ margin: "0 0 12px", font: "400 20px Georgia,serif" }}>Payment method</h3><label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14 }}><input type="radio" name="paymentMethod" value="bank-transfer" checked={paymentMethod === "bank-transfer"} onChange={() => setPaymentMethod("bank-transfer")} /> Bank transfer</label><p style={{ color: "#68635b", fontSize: 12, lineHeight: 1.6, marginBottom: 0 }}>The business’s bank details and transfer instructions will appear after you place your order. Payment is only confirmed after the business verifies receipt.</p></section>}

              {error && <p role="alert" style={{ color: "#a33b2d", margin: 0 }}>{error}</p>}
              <button disabled={loading} style={{ padding: 16, border: 0, background: loading ? "#aaa49a" : "#292720", color: "#fff", cursor: loading ? "not-allowed" : "pointer", font: "inherit" }}>{loading ? "Submitting order…" : "Place order"}</button>
              <small style={{ color: "#777064", lineHeight: 1.5 }}>Placing this order does not charge your card. The business will confirm payment and delivery arrangements with you.</small>
            </form>
            <aside style={{ background: "#fffdf9", border: "1px solid #e6dfd4", padding: 24, width: "100%", minWidth: 0, boxSizing: "border-box" }}>
              <p style={{ color: "#9a7845", fontSize: 11, letterSpacing: ".14em", fontWeight: 700 }}>{businessName.toUpperCase()}</p>
              <h2 style={{ font: "400 25px Georgia,serif", margin: "8px 0 18px" }}>Order summary</h2>
              {visibleItems.map(item => <div key={item.key} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "12px 0", borderBottom: "1px solid #eee8df", fontSize: 14 }}><span>{item.name} × {item.quantity}</span><strong>₦{(Number(item.priceKobo) * item.quantity / 100).toLocaleString("en-NG")}</strong></div>)}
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
