"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";

type SubmittedOrder = {
  reference: string;
  businessSlug: string;
  businessName: string;
  whatsappNumber: string | null;
  totalKobo: string;
  items: { name: string; quantity: number; unitPriceKobo: string }[];
  whatsappHref?: string;
};

export default function CartPage() {
  const { items, setQuantity, removeItem, clearCart, refreshAvailability } = useCart();
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<SubmittedOrder[]>([]);
  const totalKobo = useMemo(
    () => items.reduce((sum, item) => sum + BigInt(item.priceKobo) * BigInt(item.quantity), BigInt(0)),
    [items]
  );
  const groups = useMemo(() => {
    const map = new Map<string, typeof items>();
    for (const item of items) map.set(item.businessSlug, [...(map.get(item.businessSlug) ?? []), item]);
    return Array.from(map.entries());
  }, [items]);
  const containsVehicle = items.some((item) => item.itemType === "vehicle");
  const hasUnavailableProducts = items.some((item) => item.itemType === "product" && item.availabilityStatus !== "AVAILABLE");

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshAvailability(true);
    }, 30000);
    return () => window.clearInterval(interval);
  }, [refreshAvailability]);

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length || containsVehicle) return;
    if (hasUnavailableProducts) {
      setError("Some items are no longer available in the selected quantities. Review the stock messages in your cart.");
      await refreshAvailability(true);
      return;
    }
    setSubmitting(true);
    setError("");
    setSuccess([]);
    const website = String(new FormData(event.currentTarget).get("website") ?? "");
    try {
      const orders = groups.map(([businessSlug, businessItems]) => ({
        businessSlug,
        items: businessItems.map((item) => ({
          itemId: item.itemId,
          variantId: item.variantId || null,
          itemType: item.itemType,
          quantity: item.quantity
        }))
      }));
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerName, customerEmail, customerPhone, deliveryAddress, website, orders })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to submit your order.");
      const prepared: SubmittedOrder[] = (data.orders || []).map((order: SubmittedOrder) => {
        const recipient = (order.whatsappNumber || "").replace(/[^0-9]/g, "");
        const message = [
          `New customer order for ${order.businessName}`,
          `Order reference: ${order.reference}`,
          `Customer: ${customerName}`,
          `Phone: ${customerPhone}`,
          `Address: ${deliveryAddress}`,
          "Items:",
          ...order.items.map((item) => `- ${item.name} x ${item.quantity} (₦${(Number(item.unitPriceKobo) / 100).toLocaleString("en-NG")})`),
          `Order total: ₦${(Number(order.totalKobo) / 100).toLocaleString("en-NG")}`,
          "Please confirm availability and payment instructions."
        ].join("\n");
        return {
          ...order,
          whatsappHref: recipient ? `https://wa.me/${recipient}?text=${encodeURIComponent(message)}` : undefined
        };
      });
      setSuccess(prepared);
      clearCart();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "We could not submit your order. Please try again.");
      void refreshAvailability(true);
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: 13, border: "1px solid #cfc5b7", background: "#fff", color: "#292720", minWidth: 0, borderRadius: 4 };
  return (
    <main className="cart-page">
      <header className="cart-page-header">
        <Link href="/" className="cart-brand">YOU & I GROUP OF COMPANIES</Link>
        <Link href="/">← Continue browsing</Link>
      </header>
      <div className="cart-content">
        <p className="eyebrow dark"><span /> YOUR SHOPPING CART</p>
        <h1>Your selected items.</h1>
        {success.length > 0 ? (
          <section style={{ background: "#fffdf9", border: "1px solid #e6dfd4", padding: "clamp(20px,4vw,34px)", marginTop: 22 }}>
            <p style={{ color: "#397247", fontWeight: 700 }}>ORDER REQUEST SUBMITTED</p>
            <h2 style={{ marginTop: 0 }}>Thank you. Your orders have been recorded.</h2>
            <p style={{ color: "#68635b", lineHeight: 1.6 }}>Each business has a separate order reference. Availability and payment details must be confirmed by the business; no payment has been collected on this website.</p>
            <div style={{ display: "grid", gap: 14, marginTop: 20 }}>
              {success.map((order) => <article key={order.reference} style={{ border: "1px solid #e6dfd4", padding: 16 }}>
                <strong>{order.businessName}</strong>
                <p style={{ margin: "8px 0" }}>Order reference: <strong>{order.reference}</strong></p>
                <p style={{ margin: "6px 0" }}>Total: ₦{(Number(order.totalKobo) / 100).toLocaleString("en-NG")}</p>
                <ul>{order.items.map((item, index) => <li key={item.name + index}>{item.name} × {item.quantity}</li>)}</ul>
                <Link href={`/customer?reference=${encodeURIComponent(order.reference)}#track-order`}>Track this order ↗</Link>
                {order.whatsappHref ? <p><a className="gold-btn" href={order.whatsappHref} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", textDecoration: "none", marginTop: 12 }}>Send order to {order.businessName} on WhatsApp ↗</a><small style={{ display: "block", color: "#68635b", marginTop: 7 }}>WhatsApp opens with the order details prepared. Tap Send to notify the business.</small></p> : <p style={{ color: "#68635b", fontSize: 13 }}>This business has not configured a WhatsApp notification recipient. Your order is still saved.</p>}
              </article>)}
            </div>
            <p style={{ marginTop: 22 }}><Link className="gold-btn" href="/#companies">Continue shopping</Link></p>
          </section>
        ) : items.length === 0 ? (
          <div className="cart-empty">
            <h2>Your cart is empty.</h2>
            <p>Browse products and available vehicles from our businesses and add what you need.</p>
            <Link className="gold-btn" href="/#companies">Explore our businesses</Link>
          </div>
        ) : (
          <>
            {groups.map(([slug, groupItems]) => (
              <section className="cart-business-group" key={slug}>
                <h2>{groupItems[0].businessName}</h2>
                {groupItems.map((item) => (
                  <article className="cart-line" key={item.key}>
                    {item.imageUrl ? <img src={item.imageUrl} alt={item.name} /> : <div className="cart-image-placeholder">Y&I</div>}
                    <div className="cart-line-info">
                      <small>{item.itemType === "vehicle" ? "Vehicle" : "Product"}</small>
                      <h3>{item.name}</h3>
                      {(item.sizeLabel || item.colorLabel) && <p className="cart-variant-label">{[item.sizeLabel, item.colorLabel].filter(Boolean).join(" · ")}</p>}
                      <p>₦{(Number(item.priceKobo) / 100).toLocaleString("en-NG")}</p>
                      {item.itemType === "product" && item.availabilityStatus !== "AVAILABLE" && <p role="status" style={{ color: item.availabilityStatus === "OUT_OF_STOCK" || item.availabilityStatus === "UNAVAILABLE" ? "#a33b2d" : "#8a5a18", fontSize: 12, fontWeight: 700, margin: "6px 0" }}>{item.availabilityStatus === "OUT_OF_STOCK" ? "OUT OF STOCK" : item.availabilityStatus === "INSUFFICIENT_STOCK" ? `Only ${item.maxQuantity} available. Reduce quantity.` : item.availabilityStatus === "UNAVAILABLE" ? "NO LONGER AVAILABLE" : item.availabilityStatus === "CHECK_FAILED" ? "Could not refresh stock. Refresh this page." : "Checking availability…"}</p> }
                      <button type="button" className="cart-remove" onClick={() => removeItem(item.key)}>Remove</button>
                    </div>
                    <div className="cart-quantity">
                      <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(item.key, item.quantity - 1)}>−</button>
                      <span>{item.quantity}</span>
                      <button type="button" aria-label="Increase quantity" disabled={item.quantity >= item.maxQuantity} onClick={() => setQuantity(item.key, item.quantity + 1)}>+</button>
                    </div>
                    <strong>₦{(Number(item.priceKobo) * item.quantity / 100).toLocaleString("en-NG")}</strong>
                  </article>
                ))}
              </section>
            ))}
            <div className="cart-summary">
              <div><span>Subtotal</span><strong>₦{(Number(totalKobo) / 100).toLocaleString("en-NG")}</strong></div>
              <p>Delivery charges, if applicable, will be confirmed by the business.</p>
              {containsVehicle ? (
                <p role="note" style={{ color: "#8a4b18", lineHeight: 1.6 }}>Vehicle requests are currently handled directly by You & I Autos. Remove vehicle items from this cart and use the Autos enquiry form to continue. Product orders can still be submitted here.</p>
              ) : (
                <form onSubmit={submitOrder} style={{ display: "grid", gap: 13, marginTop: 20 }}>
                  <h2 style={{ margin: "0 0 3px", fontSize: 20 }}>Customer and delivery details</h2>
                  <label style={{ display: "grid", gap: 7 }}>Full name<input required maxLength={100} autoComplete="name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Enter your full name" style={inputStyle} /></label>
                  <label style={{ display: "grid", gap: 7 }}>Email address<input required type="email" maxLength={254} autoComplete="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder="Enter your email address" style={inputStyle} /></label>
                  <label style={{ display: "grid", gap: 7 }}>Phone number<input required type="tel" maxLength={25} autoComplete="tel" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} placeholder="Enter your phone number" style={inputStyle} /></label>
                  <label style={{ display: "grid", gap: 7 }}>Address<textarea required maxLength={1000} autoComplete="street-address" rows={3} value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} placeholder="Enter your delivery address" style={inputStyle} /></label>
                  <section aria-label="Payment options" style={{ border: "1px solid #e6dfd4", borderRadius: 8, padding: 15, background: "#faf9f6", display: "grid", gap: 6 }}>
                    <strong style={{ fontSize: 14 }}>Payment</strong>
                    <span style={{ fontSize: 13, color: "#68635b" }}>Online payment options will be available here once the payment gateway is added.</span>
                    <span style={{ display: "inline-flex", width: "fit-content", border: "1px solid #d9d2c8", borderRadius: 20, padding: "4px 9px", fontSize: 11, color: "#777", fontWeight: 700 }}>COMING LATER</span>
                  </section>
                  <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1 }} />
                  {error && <p role="alert" style={{ color: "#a33b2d", margin: 0 }}>{error}</p>}
                  {hasUnavailableProducts && <p role="alert" style={{ color: "#a33b2d", margin: 0, lineHeight: 1.5 }}>Please update or remove unavailable items before submitting your order.</p>}
                  <button type="submit" className="gold-btn" disabled={submitting || hasUnavailableProducts}>{submitting ? "Submitting order…" : "Submit order request"}</button>
                  <small style={{ color: "#68635b", lineHeight: 1.5 }}>We will send your order receipt and reference to this email address. No online payment is taken. The business will confirm product availability, delivery and payment instructions. Your cart is cleared only after all business orders are saved successfully.</small>
                </form>
              )}
              <button type="button" className="cart-remove" onClick={clearCart} style={{ marginTop: 16 }}>Clear cart</button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
