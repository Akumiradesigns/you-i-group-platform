"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type SavedProduct = { key: string; businessSlug: string; businessName: string; productId: string; name: string; priceKobo: string; imageUrl: string | null };

export default function WishlistPage() {
  const [items, setItems] = useState<SavedProduct[]>([]);
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem("you-i-group-wishlist-v1") || "[]")); } catch { setItems([]); }
  }, []);
  function remove(key: string) {
    const next = items.filter(item => item.key !== key);
    setItems(next); localStorage.setItem("you-i-group-wishlist-v1", JSON.stringify(next));
  }
  return <main style={{ minHeight: "100svh", background: "#f7f4ee", color: "#25231f" }}>
    <header style={{ display: "flex", justifyContent: "space-between", padding: "22px clamp(20px, 5vw, 72px)", borderBottom: "1px solid #e6dfd4" }}>
      <Link href="/" style={{ color: "inherit", textDecoration: "none", fontWeight: 700 }}>YOU &amp; I GROUP</Link><Link href="/customer" style={{ color: "inherit" }}>Customer Portal</Link>
    </header>
    <section style={{ maxWidth: 1080, margin: "0 auto", padding: "54px 22px 90px" }}>
      <p style={{ color: "#9a7845", letterSpacing: ".16em", fontSize: 12, fontWeight: 700 }}>SAVED ITEMS</p>
      <h1 style={{ fontFamily: "Georgia, serif", fontSize: "clamp(36px, 6vw, 58px)", fontWeight: 400, margin: "12px 0" }}>My Wishlist</h1>
      {items.length === 0 ? <div style={{ padding: 28, background: "#fffdf9", border: "1px solid #e6dfd4", marginTop: 24 }}>
        <h2 style={{ fontFamily: "Georgia, serif", fontWeight: 400 }}>Your wishlist is empty.</h2>
        <p style={{ color: "#68635b", lineHeight: 1.6 }}>When browsing a product, open its details and choose “Save to Wishlist” to keep it here.</p>
        <Link href="/#companies" style={{ display: "inline-block", marginTop: 10, padding: "13px 18px", background: "#292720", color: "white", textDecoration: "none" }}>Browse businesses</Link>
      </div> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 16, marginTop: 26 }}>
        {items.map(item => <article key={item.key} style={{ background: "#fffdf9", border: "1px solid #e6dfd4", padding: 16 }}>
          {item.imageUrl ? <img src={item.imageUrl} alt={item.name} style={{ width: "100%", height: 210, objectFit: "contain" }} /> : <div style={{ height: 210, display: "grid", placeItems: "center", background: "#f7f4ee" }}>YOU &amp; I</div>}
          <small style={{ color: "#9a7845" }}>{item.businessName}</small><h2 style={{ fontSize: 18 }}>{item.name}</h2>
          <strong>₦{(Number(item.priceKobo) / 100).toLocaleString("en-NG")}</strong>
          <button onClick={() => remove(item.key)} style={{ display: "block", marginTop: 16, padding: "10px 14px", border: "1px solid #cfc5b7", background: "transparent", cursor: "pointer" }}>Remove</button>
        </article>)}
      </div>}
    </section>
  </main>;
}
