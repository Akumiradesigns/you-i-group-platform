import Link from "next/link";
import { businesses } from "@/lib/businesses";

export default function CustomerPortalPage() {
  return (
    <main style={{ minHeight: "100svh", background: "#f7f4ee", color: "#25231f" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, padding: "22px clamp(20px, 5vw, 72px)", borderBottom: "1px solid #e6dfd4" }}>
        <Link href="/" style={{ color: "inherit", textDecoration: "none", fontWeight: 700, letterSpacing: ".08em" }}>YOU &amp; I GROUP</Link>
        <nav style={{ display: "flex", gap: 18, alignItems: "center" }}>
          <Link href="/" style={{ color: "inherit" }}>Home</Link>
          <Link href="/cart" style={{ color: "inherit" }}>Shopping Cart</Link>
        </nav>
      </header>
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "clamp(48px, 8vw, 92px) 22px 36px" }}>
        <p style={{ color: "#9a7845", letterSpacing: ".18em", fontSize: 12, fontWeight: 700 }}>CUSTOMER SERVICES &amp; SHOPPING</p>
        <h1 style={{ maxWidth: 760, fontFamily: "Georgia, serif", fontSize: "clamp(38px, 6vw, 68px)", lineHeight: 1.05, fontWeight: 400, margin: "18px 0" }}>Welcome to the YOU &amp; I Customer Portal.</h1>
        <p style={{ maxWidth: 680, fontSize: 17, lineHeight: 1.7, color: "#68635b" }}>Choose the business you want to connect with. Explore products, browse services and send an enquiry to the right team.</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
          <Link href="/#companies" style={{ background: "#292720", color: "#fff", padding: "14px 22px", textDecoration: "none" }}>Explore all businesses →</Link>
          <Link href="/cart" style={{ border: "1px solid #b9ad9b", color: "#292720", padding: "14px 22px", textDecoration: "none" }}>View shopping cart</Link>
        </div>
      </section>
      <section style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 22px 88px" }}>
        <h2 style={{ fontFamily: "Georgia, serif", fontSize: 32, fontWeight: 400, marginBottom: 24 }}>How can we help you?</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 250px), 1fr))", gap: 16 }}>
          {businesses.map((business) => (
            <Link key={business.slug} href={`/business/${business.slug}`} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 220, padding: 24, border: "1px solid #e3dbcf", background: "#fffdf9", color: "inherit", textDecoration: "none" }}>
              <div>
                <p style={{ color: "#9a7845", fontSize: 11, fontWeight: 700, letterSpacing: ".14em", margin: "0 0 14px" }}>{business.descriptor}</p>
                <h3 style={{ fontSize: 21, margin: "0 0 12px" }}>{business.name}</h3>
                <p style={{ color: "#68635b", lineHeight: 1.6, margin: 0 }}>{business.summary}</p>
              </div>
              <span style={{ marginTop: 24, fontWeight: 700 }}>Explore and enquire ↗</span>
            </Link>
          ))}
        </div>
      </section>
      <footer style={{ borderTop: "1px solid #e6dfd4", padding: "24px", textAlign: "center", color: "#777064", fontSize: 13 }}>YOU &amp; I GROUP OF COMPANIES · Customer Portal</footer>
    </main>
  );
}
