"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useCart } from "@/components/cart-provider";

export default function CartPage() {
  const { items, setQuantity, removeItem, clearCart } = useCart();
  const totalKobo = useMemo(
    () => items.reduce((sum, item) => sum + BigInt(item.priceKobo) * BigInt(item.quantity), BigInt(0)),
    [items]
  );
  const groups = useMemo(() => {
    const map = new Map<string, typeof items>();
    for (const item of items) map.set(item.businessSlug, [...(map.get(item.businessSlug) ?? []), item]);
    return Array.from(map.entries());
  }, [items]);

  return (
    <main className="cart-page">
      <header className="cart-page-header">
        <Link href="/" className="cart-brand">YOU & I GROUP OF COMPANIES</Link>
        <Link href="/">← Continue browsing</Link>
      </header>
      <div className="cart-content">
        <p className="eyebrow dark"><span /> YOUR SHOPPING CART</p>
        <h1>Your selected items.</h1>
        {items.length === 0 ? (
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
              <p>Delivery charges, if applicable, will be confirmed at checkout.</p>
              <button type="button" className="gold-btn" disabled>Secure checkout is being connected</button>
              <small>Your cart is saved on this device. No order or payment has been submitted.</small>
              <button type="button" className="cart-remove" onClick={clearCart}>Clear cart</button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
