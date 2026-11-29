"use client";

import { FormEvent, useEffect, useState } from "react";

type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  priceKobo: string;
  stock: number;
  category: { name: string; slug: string } | null;
  images: { url: string; altText: string | null }[];
};

type Props = {
  slug: string;
  mode: "commerce-and-services" | "services" | "vehicles" | "projects";
  services: string[];
  whatsappNumber?: string;
};

export default function BusinessExperience({ slug, mode, services, whatsappNumber }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogState, setCatalogState] = useState<"loading" | "ready" | "empty" | "error">("loading");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (mode !== "commerce-and-services") {
      setCatalogState("empty");
      return;
    }
    let active = true;
    fetch(`/api/catalog/${slug}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Catalogue unavailable");
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        setProducts(data.products ?? []);
        setCatalogState(data.products?.length ? "ready" : "empty");
      })
      .catch(() => active && setCatalogState("error"));
    return () => { active = false; };
  }, [slug, mode]);

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSubmitting(true);
    setNotice(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      businessSlug: slug,
      customerName: String(form.get("customerName") ?? ""),
      customerPhone: String(form.get("customerPhone") ?? ""),
      customerEmail: String(form.get("customerEmail") ?? ""),
      serviceName: String(form.get("serviceName") ?? ""),
      description: String(form.get("description") ?? ""),
      website: String(form.get("website") ?? "")
    };
    try {
      const response = await fetch("/api/service-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to submit your enquiry.");
      setReference(data.request.reference);
      setNotice({ kind: "success", text: data.message });
      formElement.reset();
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello, I would like to schedule an inspection or consultation with ${slug === "creation" ? "YOU & I Creation" : "YOU & I Management"}.`)}`
    : null;

  return (
    <section className="business-experience section-wrap">
      {mode === "commerce-and-services" && (
        <div className="catalog-block">
          <p className="eyebrow dark"><span /> PRODUCT CATALOGUE</p>
          <h2>Explore our products.</h2>
          {catalogState === "loading" && <p className="experience-muted">Loading available products…</p>}
          {catalogState === "error" && <p className="experience-muted">The product catalogue is temporarily unavailable. Please try again shortly.</p>}
          {catalogState === "empty" && <p className="experience-muted">Products will appear here as they are added to this business catalogue.</p>}
          {catalogState === "ready" && (
            <div className="catalog-grid">
              {products.map((product) => (
                <article className="catalog-card" key={product.id}>
                  {product.images[0] && <img src={product.images[0].url} alt={product.images[0].altText ?? product.name} />}
                  <div className="catalog-card-copy">
                    {product.category && <small>{product.category.name}</small>}
                    <h3>{product.name}</h3>
                    <p>{product.description}</p>
                    <strong>₦{(Number(product.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                    <span>{product.stock > 0 ? "Available" : "Currently out of stock"}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
          <p className="experience-muted">Online cart and checkout will be enabled after the secure order and payment services are configured.</p>
        </div>
      )}

      {mode === "vehicles" && (
        <div className="catalog-block">
          <p className="eyebrow dark"><span /> VEHICLE INVENTORY</p>
          <h2>Find your next vehicle.</h2>
          <p className="experience-muted">Vehicle listings, specifications, prices and availability will appear here when the Autos inventory is loaded by the business administrator.</p>
        </div>
      )}

      <div className="enquiry-block" id="enquiry">
        <div className="enquiry-intro">
          <p className="eyebrow dark"><span /> LET’S DISCUSS YOUR REQUIREMENTS</p>
          <h2>{mode === "vehicles" ? "Enquire about a vehicle." : mode === "projects" ? "Tell us about your project." : "Request a service consultation."}</h2>
          <p>Share a few details and the relevant business team will follow up. Service quotations are prepared only after the required inspection or assessment.</p>
          {whatsappHref && <a className="gold-btn" href={whatsappHref} target="_blank" rel="noreferrer">Schedule on WhatsApp ↗</a>}
          {!whatsappHref && <p className="experience-muted">Direct WhatsApp scheduling will be enabled when this business’s verified contact number is added.</p>}
        </div>
        <form className="enquiry-form" onSubmit={submitEnquiry}>
          <label>Your name<input name="customerName" required maxLength={100} autoComplete="name" /></label>
          <label>Phone number<input name="customerPhone" required maxLength={25} autoComplete="tel" /></label>
          <label>Email (optional)<input name="customerEmail" type="email" maxLength={160} autoComplete="email" /></label>
          <label>What do you need?
            <select name="serviceName" required defaultValue="">
              <option value="" disabled>Select a service or enquiry type</option>
              {services.map((service) => <option value={service} key={service}>{service}</option>)}
            </select>
          </label>
          <label>Tell us more<textarea name="description" required minLength={8} maxLength={3000} rows={4} placeholder="Describe what you need…" /></label>
          <div className="form-trap" aria-hidden="true"><label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          <button className="gold-btn" type="submit" disabled={submitting}>{submitting ? "Sending…" : "Send enquiry"}</button>
          {notice && <p className={notice.kind === "success" ? "form-success" : "form-error"} role="status">{notice.text}{reference && <><br />Your reference: <strong>{reference}</strong></>}</p>}
        </form>
      </div>
    </section>
  );
}
