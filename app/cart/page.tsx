"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-provider";

export default function CartPage() {
  const { items, setQuantity, removeItem, clearCart, hydrated: cartHydrated } = useCart();
  const [businessSlug, setBusinessSlug] = useState<string | null>(null);
  const [scopeReady, setScopeReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setBusinessSlug(params.get("business"));
    setScopeReady(true);
  }, []);

  const visibleItems = useMemo(
    () => businessSlug ? items.filter((item) => item.businessSlug === businessSlug) : items,
    [items, businessSlug]
  );
  const totalKobo = useMemo(
    () => visibleItems.reduce((sum, item) => sum + BigInt(item.priceKobo) * BigInt(item.quantity), BigInt(0)),
    [visibleItems]
  );
  const groups = useMemo(() => {
    const map = new Map<string, typeof visibleItems>();
    for (const item of visibleItems) map.set(item.businessSlug, [...(map.get(item.businessSlug) ?? []), item]);
    return Array.from(map.entries());
  }, [visibleItems]);

  const businessLabel = visibleItems[0]?.businessName ?? (businessSlug
    ? businessSlug.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
    : "");
  const continueHref = businessSlug ? `/business/${businessSlug}` : "/";
  const clearVisibleCart = () => {
    if (businessSlug) visibleItems.forEach((item) => removeItem(item.key));
    else clearCart();
  };

  return (
    <main className="cart-page">
      <header className="cart-page-header">
        <Link href="/" className="cart-brand">YOU & I GROUP OF COMPANIES</Link>
        <Link href={continueHref}>← Continue browsing</Link>
      </header>
      <div className="cart-content">
        <p className="eyebrow dark"><span /> {businessSlug ? businessLabel.toUpperCase() + " SHOPPING CART" : "YOUR SHOPPING CART"}</p>
        <h1>{businessSlug ? businessLabel + " selected items." : "Your selected items."}</h1>
        {!scopeReady || !cartHydrated ? (
          <div className="cart-empty"><p>Loading your cart…</p></div>
        ) : visibleItems.length === 0 ? (
          <div className="cart-empty">
            <h2>Your {businessSlug ? businessLabel + " " : ""}cart is empty.</h2>
            <p>{businessSlug ? "Browse this business's products and add what you need." : "Browse products and available vehicles from our businesses and add what you need."}</p>
            <Link className="gold-btn" href={businessSlug ? `/business/${businessSlug}` : "/#companies"}>{businessSlug ? "Explore " + businessLabel : "Explore our businesses"}</Link>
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
                {groupItems.every((item) => item.itemType === "product") ? (
                  <div style={{ display: "flex", justifyContent: "flex-end", padding: "18px 0 4px" }}>
                    <Link href={`/checkout?business=${encodeURIComponent(slug)}`} className="gold-btn">Continue to checkout →</Link>
                  </div>
                ) : (
                  <div style={{ display: "flex", justifyContent: "flex-end", padding: "18px 0 4px" }}>
                    <Link href={`/checkout?business=${encodeURIComponent(slug)}`} className="gold-btn">Continue to checkout →</Link>
                  </div>
                )}
              </section>
            ))}
            <div className="cart-summary">
              <div><span>Subtotal</span><strong>₦{(Number(totalKobo) / 100).toLocaleString("en-NG")}</strong></div>
              <p>Delivery charges, if applicable, will be confirmed at checkout.</p>
              <p>Checkout is completed separately for each business above. Delivery charges are confirmed by the business before fulfilment.</p>
              <small>Your cart is saved on this device. No order or payment has been submitted.</small>
              <button type="button" className="cart-remove" onClick={clearVisibleCart}>Clear {businessSlug ? businessLabel + " " : ""}cart</button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
