"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/cart-provider";

type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  priceKobo: string;
  stock: number;
  category: { name: string; slug: string } | null;
  images: { url: string; altText: string | null }[];
  variants: { id: string; sku: string; size: string | null; color: string | null; priceKobo: string; stock: number }[];
};

type Vehicle = {
  id: string; make: string; model: string; year: number; trim: string | null;
  vehicleType: string; mileageKm: number | null; condition: string; priceKobo: string;
  description: string; transmission: string | null; fuelType: string | null;
  exteriorColor: string | null; images: { url: string; altText: string | null }[];
};

type Props = {
  slug: string;
  businessName: string;
  mode: "commerce-and-services" | "services" | "vehicles" | "projects";
  services: string[];
  whatsappNumber?: string;
};

export default function BusinessExperience({ slug, businessName, mode, services, whatsappNumber }: Props) {
  const { addItem, count } = useCart();
  const [addedMessage, setAddedMessage] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [productSelections, setProductSelections] = useState<Record<string, { size: string; color: string; imageIndex: number }>>({});
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [makeFilter, setMakeFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [priceFilter, setPriceFilter] = useState("");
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

  useEffect(() => {
    if (mode !== "vehicles") return;
    let active = true;
    fetch("/api/vehicles?business=autos", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Vehicle inventory unavailable");
        return response.json();
      })
      .then((data) => { if (active) setVehicles(data.vehicles ?? []); })
      .catch(() => active && setCatalogState("error"));
    return () => { active = false; };
  }, [mode]);

  const filteredVehicles = vehicles.filter((vehicle) => {
    const search = makeFilter.trim().toLowerCase();
    const matchesMake = !search || (vehicle.make + " " + vehicle.model).toLowerCase().includes(search);
    const matchesType = !typeFilter || vehicle.vehicleType.toLowerCase() === typeFilter.toLowerCase();
    const matchesYear = !yearFilter || vehicle.year >= Number(yearFilter);
    const matchesPrice = !priceFilter || Number(vehicle.priceKobo) <= Number(priceFilter) * 100;
    return matchesMake && matchesType && matchesYear && matchesPrice;
  });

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
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello, I would like to make a quick booking/enquiry with ${businessName}.`)}`
    : null;

  return (
    <section className="business-experience section-wrap">
      {mode === "commerce-and-services" && <div className="cart-shortcut"><Link href="/cart">Shopping cart ({count}) ↗</Link></div>}
      {mode === "commerce-and-services" && (
        <div className="catalog-block">
          <p className="eyebrow dark"><span /> PRODUCT CATALOGUE</p>
          <h2>Explore our products.</h2>
          {catalogState === "loading" && <p className="experience-muted">Loading available products…</p>}
          {catalogState === "error" && <p className="experience-muted">The product catalogue is temporarily unavailable. Please try again shortly.</p>}
          {catalogState === "empty" && <p className="experience-muted">Products will appear here as they are added to this business catalogue.</p>}
          {catalogState === "ready" && (
            <div className="catalog-grid">
              {products.map((product) => {
                const selection = productSelections[product.id] ?? { size: "", color: "", imageIndex: 0 };
                const sizes = Array.from(new Set(product.variants.map((variant) => variant.size).filter((value): value is string => Boolean(value))));
                const colors = Array.from(new Set(product.variants.map((variant) => variant.color).filter((value): value is string => Boolean(value))));
                const selectedVariant = product.variants.length
                  ? product.variants.find((variant) => (variant.size ?? "") === selection.size && (variant.color ?? "") === selection.color)
                  : null;
                const currentPrice = selectedVariant?.priceKobo ?? product.priceKobo;
                const currentStock = selectedVariant?.stock ?? product.stock;
                const selectedImage = product.images[selection.imageIndex] ?? product.images[0];
                const needsChoice = product.variants.length > 0 && !selectedVariant;
                return (
                  <article className="catalog-card" key={product.id}>
                    {selectedImage && <img src={selectedImage.url} alt={selectedImage.altText ?? product.name} loading="lazy" decoding="async" />}
                    {product.images.length > 1 && <div className="product-gallery-thumbs" aria-label={product.name + " photographs"}>
                      {product.images.slice(0, 4).map((image, index) => <button type="button" key={image.url + index} className={selection.imageIndex === index ? "active" : ""} aria-label={"View product photo " + (index + 1)} onClick={() => setProductSelections((current) => ({ ...current, [product.id]: { ...selection, imageIndex: index } }))}><img src={image.url} alt={image.altText ?? (product.name + " view " + (index + 1))} loading="lazy" /></button>)}
                    </div>}
                    <div className="catalog-card-copy">
                      {product.category && <small>{product.category.name}</small>}
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>
                      {sizes.length > 0 && <label className="product-option">Size
                        <select value={selection.size} onChange={(event) => setProductSelections((current) => ({ ...current, [product.id]: { ...selection, size: event.target.value } }))}>
                          <option value="">Choose size</option>
                          {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </label>}
                      {colors.length > 0 && <label className="product-option">Colour
                        <select value={selection.color} onChange={(event) => setProductSelections((current) => ({ ...current, [product.id]: { ...selection, color: event.target.value } }))}>
                          <option value="">Choose colour</option>
                          {colors.map((color) => <option key={color} value={color}>{color}</option>)}
                        </select>
                      </label>}
                      {product.variants.length > 0 && !needsChoice && <small>Selected option: {[selectedVariant?.size, selectedVariant?.color].filter(Boolean).join(" · ")}</small>}
                      <strong>₦{(Number(currentPrice) / 100).toLocaleString("en-NG")}</strong>
                      <span>{currentStock > 0 ? "Available" : "Currently out of stock"}</span>
                      <button className="cart-add-button" type="button" disabled={currentStock < 1 || needsChoice} onClick={() => { addItem({ businessSlug: slug, businessName, itemType: "product", itemId: product.id, variantId: selectedVariant?.id ?? null, sizeLabel: selectedVariant?.size ?? null, colorLabel: selectedVariant?.color ?? null, name: product.name, priceKobo: currentPrice, maxQuantity: currentStock, imageUrl: selectedImage?.url ?? null }); setAddedMessage(product.name + " added to your cart."); }}>Add to Cart</button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <p className="experience-muted">Online cart and checkout will be enabled after the secure order and payment services are configured.</p>
        </div>
      )}

      {mode === "vehicles" && (
        <div className="catalog-block">
          <p className="eyebrow dark"><span /> BUY A VEHICLE · AVAILABLE INVENTORY</p>
          <h2>Browse vehicles available for purchase.</h2>
          <div className="vehicle-filters">
            <label>Make or model<input value={makeFilter} onChange={(event) => setMakeFilter(event.target.value)} placeholder="e.g. Toyota, Lexus" /></label>
            <label>Vehicle type<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">All types</option><option>SUV</option><option>Saloon</option><option>Coupe</option><option>Truck</option><option>Van</option><option>Bus</option></select></label>
            <label>Year from<input type="number" min="1980" max="2035" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)} placeholder="e.g. 2018" /></label>
            <label>Maximum price (₦)<input type="number" min="0" value={priceFilter} onChange={(event) => setPriceFilter(event.target.value)} placeholder="Your budget" /></label>
          </div>
          {catalogState === "error" && <p className="experience-muted">Vehicle inventory is temporarily unavailable.</p>}
          {vehicles.length === 0 && catalogState !== "error" && <p className="experience-muted">Vehicle listings will appear here when the Autos inventory is added by the business administrator.</p>}
          {vehicles.length > 0 && filteredVehicles.length === 0 && <p className="experience-muted">No available vehicles match those filters.</p>}
          <div className="catalog-grid">
            {filteredVehicles.map((vehicle) => (
              <article className="catalog-card" key={vehicle.id}>
                {vehicle.images[0] && <img src={vehicle.images[0].url} alt={vehicle.images[0].altText ?? (vehicle.year + " " + vehicle.make + " " + vehicle.model)} loading="lazy" decoding="async" />}
                <div className="catalog-card-copy">
                  <small>{vehicle.condition.replaceAll("_", " ")}</small>
                  <h3>{vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim ?? ""}</h3>
                  <p>{vehicle.description}</p>
                  <strong>₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                  <span>{[vehicle.vehicleType, vehicle.mileageKm ? vehicle.mileageKm.toLocaleString() + " km" : "", vehicle.transmission, vehicle.fuelType, vehicle.exteriorColor].filter(Boolean).join(" · ")}</span>
                  <button className="cart-add-button" type="button" onClick={() => { addItem({ businessSlug: slug, businessName, itemType: "vehicle", itemId: vehicle.id, name: vehicle.year + " " + vehicle.make + " " + vehicle.model, priceKobo: vehicle.priceKobo, maxQuantity: 1, imageUrl: vehicle.images[0]?.url ?? null }); setAddedMessage(vehicle.year + " " + vehicle.make + " " + vehicle.model + " added to your cart."); }}>Add to cart</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {addedMessage && <p className="cart-added-notice" role="status">{addedMessage} <Link href="/cart">View cart</Link></p>}
      <div className="enquiry-block quick-contact-block" id="enquiry">
        <div className="enquiry-intro">
          <p className="eyebrow dark"><span /> QUICK BOOKING</p>
          <h2>Ready to get started?</h2>
          <p>No lengthy forms. Contact the right business team directly on WhatsApp and tell them what you need.</p>
          {whatsappHref ? <a className="gold-btn" href={whatsappHref} target="_blank" rel="noreferrer">Book or enquire on WhatsApp ↗</a> : <p className="experience-muted">Contact details for this business will be available shortly.</p>}
        </div>
      </div>
    </section>
  );
}
