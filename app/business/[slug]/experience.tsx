"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

type Category = { id: string; name: string; slug: string };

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
  showQuickBooking?: boolean;
};

export default function BusinessExperience({ slug, businessName, mode, services, whatsappNumber, showQuickBooking = true }: Props) {
  const { addItem, count } = useCart();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [productSelections, setProductSelections] = useState<Record<string, { size: string; color: string; imageIndex: number }>>({});
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [addedMessage, setAddedMessage] = useState("");
  const [savedProductIds, setSavedProductIds] = useState<string[]>([]);

  useEffect(() => { setDetailQuantity(1); }, [activeProduct?.id]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const vehicleRailRef = useRef<HTMLDivElement | null>(null);
  const [showcaseVideo, setShowcaseVideo] = useState("");
  const [activeVehicle, setActiveVehicle] = useState<Vehicle | null>(null);
  const [activeVehicleImageIndex, setActiveVehicleImageIndex] = useState(0);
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
    fetch(`/api/catalog/${slug}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Catalogue unavailable");
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        setProducts(data.products ?? []);
        setCategories(data.categories ?? []);
        setCatalogState((data.products?.length || data.categories?.length) ? "ready" : "empty");
      })
      .catch(() => active && setCatalogState("error"));
    return () => { active = false; };
  }, [slug, mode]);

  useEffect(() => {
    if (mode !== "vehicles") return;
    let active = true;
    fetch("/api/autos-showcase", { cache: "no-store" }).then((response) => response.json()).then((data) => { if (active) setShowcaseVideo(data.url ?? ""); }).catch(() => { if (active) setShowcaseVideo(""); });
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
        <div className={slug === "sweep-feet" ? "catalog-block creation-catalog-block sweep-feet-catalog-block" : "catalog-block creation-catalog-block"}>
          <p className="eyebrow dark"><span /> PRODUCT CATALOGUE</p>
          <h2>Explore our products.</h2>
          {catalogState === "loading" && <p className="experience-muted">Loading available products…</p>}
          {catalogState === "error" && <p className="experience-muted">The product catalogue is temporarily unavailable. Please try again shortly.</p>}
          {catalogState === "empty" && slug !== "sweep-feet" && <p className="experience-muted">Products will appear here as they are added to this business catalogue.</p>}
          {(catalogState === "ready" || (slug === "sweep-feet" && catalogState === "empty")) && (
            <div className="creation-home-collections">
              {(slug === "sweep-feet" ? ["cleaning-chemicals", "cleaning-machines", "cleaning-equipment"].map((categorySlug) => categories.find((item) => item.slug === categorySlug) ?? ({ id: categorySlug, name: categorySlug === "cleaning-chemicals" ? "Cleaning Chemicals" : categorySlug === "cleaning-machines" ? "Cleaning Machines" : "Cleaning Equipment", slug: categorySlug })) : categories).map((category, index) => {
                const categoryProducts = products.filter((product) => product.category?.slug === category.slug);
                if (slug === "sweep-feet") {
                  const actionLabel = category.slug === "cleaning-chemicals"
                    ? "View All Chemicals"
                    : category.slug === "cleaning-machines"
                      ? "View More Machines"
                      : "View More Equipment";
                  if (category.slug === "cleaning-machines") {
                    const machineImage = categoryProducts.find((product) => product.images[0])?.images[0];
                    return (
                      <section className="creation-category sweep-feet-machine-feature" key={category.id}>
                        <Link className="creation-feature-link" href={`/business/${slug}/category/${category.slug}`} aria-label="Discover Cleaning Machines">
                          {machineImage
                            ? <img className="creation-feature-photo" src={machineImage.url} alt={machineImage.altText ?? "Cleaning Machines"} loading="lazy" decoding="async" />
                            : <span className="creation-feature-photo creation-feature-photo-empty" />}
                          <span className="creation-feature-shade" />
                          <span className="creation-feature-copy">
                            <small>SWEEP FEET STORE</small>
                            <strong>Cleaning Machines</strong>
                            <span className="creation-category-action">Discover <b>→</b></span>
                          </span>
                        </Link>
                      </section>
                    );
                  }
                  return (
                    <section className="creation-category" key={category.id}>
                      <div className="creation-category-heading">
                        <div>
                          <p className="creation-category-kicker">SWEEP FEET STORE</p>
                          <h3>{category.name}</h3>
                        </div>
                      </div>
                      <div className="creation-product-rail">
                        {categoryProducts.slice(0, 4).map((product) => {
                          const firstImage = product.images[0];
                          return (
                            <article className="creation-rail-card" key={product.id}>
                              <button className="catalog-card-open" type="button" onClick={() => setActiveProduct(product)} aria-label={"View " + product.name}>
                                <span className="creation-rail-image">
                                  {firstImage ? <img src={firstImage.url} alt={firstImage.altText ?? product.name} loading="lazy" decoding="async" /> : <span className="catalog-no-image">Image coming soon</span>}
                                </span>
                                <span className="creation-rail-copy">
                                  <strong>{product.name}</strong>
                                  <b>₦{(Number(product.priceKobo) / 100).toLocaleString("en-NG")}</b>
                                </span>
                              </button>
                            </article>
                          );
                        })}
                        {categoryProducts.length === 0 && <p className="creation-empty-category">Products in this category will appear here when added to the Sweep Feet catalogue.</p>}
                      </div>
                      <Link className="creation-category-shop-bottom" href={`/business/${slug}/category/${category.slug}`}>{actionLabel} <b>→</b></Link>
                    </section>
                  );
                }
                const featured = index === 1 || index === 2 || index === 5;
                const featureFallbacks: Record<string, string> = {
                  "decor-pieces": "https://images.squarespace-cdn.com/content/v1/58a9c86a37c581c0130f3589/1700570944216-RY4TD9M42TZUH7KI9NIG/LOUNGE_SCHEME%2B2.jpg",
                    "lighting-chandeliers": "https://www.costantinidesign.com/cdn/shop/files/Nebula_60_Pendant_Natural_by_Mirei_Monticelli_00_WBG.jpg?v=1784208258&width=3840",
                  "curtains-soft-furnishings": "https://cdn.shopify.com/s/files/1/0726/7182/2131/files/Ultra-realistic_editorial_style_living_room_interior_in_a_bright_modern_USA_home_soft_natural_morning_light_pouring_through_oversized_linen_curtains_luxurious_layered_sofa_styling_wit.png?v=1778577404",
                  "fluted-walls-panels": "https://sculptform.com/hubfs/Imported_Blog_Media/Upper-House_SB_100_landscape.jpg",
                  "sculptures": "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=1400&q=90"
                };
                const featureImage = categoryProducts.find((product) => product.images[0])?.images[0]?.url ?? featureFallbacks[category.slug];
                return (
                  <section className={featured ? "creation-category creation-category-featured" : "creation-category"} key={category.id}>
                    {featured ? (
                      <>
                      <Link className="creation-feature-link" href={`/business/${slug}/category/${category.slug}`} aria-label={`Discover more in ${category.name}`}>
                        {featureImage ? <img className="creation-feature-photo" src={featureImage} alt={category.name} loading="lazy" decoding="async" /> : <span className="creation-feature-photo creation-feature-photo-empty" />}
                        <span className="creation-feature-shade" />
                        <span className="creation-feature-copy">
                          <small>DISCOVER THE COLLECTION</small>
                          <strong>{category.name}</strong>
                          <span className="creation-category-action">Discover More <b>→</b></span>
                        </span>
                      </Link>
                      <Link className="creation-category-shop-bottom" href={`/business/${slug}/category/${category.slug}`}>Shop More from {category.name} <b>→</b></Link>
                      </>
                    ) : (
                      <>
                        <div className="creation-category-heading">
                          <div><p className="creation-category-kicker">COLLECTION 0{index + 1}</p><h3>{category.name}</h3></div>
                          <Link className="creation-category-shop-link" href={`/business/${slug}/category/${category.slug}`}>Shop More <b>→</b></Link>
                        </div>
                        <div className="creation-product-rail">
                          {categoryProducts.slice(0, 7).map((product) => {
                            const firstImage = product.images[0];
                            return (
                              <article className="creation-rail-card" key={product.id}>
                                <button className="catalog-card-open" type="button" onClick={() => setActiveProduct(product)} aria-label={"View " + product.name}>
                                  <span className="creation-rail-image">
                                    {firstImage ? <img src={firstImage.url} alt={firstImage.altText ?? product.name} loading="lazy" decoding="async" /> : <span className="catalog-no-image">Image coming soon</span>}
                                  </span>
                                  <span className="creation-rail-copy">
                                    <strong>{product.name}</strong>
                                    <b>₦{(Number(product.priceKobo) / 100).toLocaleString("en-NG")}</b>
                                  </span>
                                </button>
                              </article>
                            );
                          })}
                          {categoryProducts.length === 0 && <p className="creation-empty-category">New pieces in this collection will appear here soon.</p>}
                        </div>
                        <Link className="creation-category-shop-bottom" href={`/business/${slug}/category/${category.slug}`}>Shop More from {category.name} <b>→</b></Link>
                      </>
                    )}
                  </section>
                );
              })}
              <Link className="creation-shop-all" href={`/business/${slug}/category/all`}>Shop All Products <span>Explore all seven collections</span><b>→</b></Link>
            </div>
          )}
          {activeProduct && (() => {
            const selection = productSelections[activeProduct.id] ?? { size: "", color: "", imageIndex: 0 };
            const sizes = Array.from(new Set(activeProduct.variants.map((variant) => variant.size).filter((value): value is string => Boolean(value))));
            const colors = Array.from(new Set(activeProduct.variants.map((variant) => variant.color).filter((value): value is string => Boolean(value))));
            const selectedVariant = activeProduct.variants.length === 1 ? activeProduct.variants[0] : activeProduct.variants.find((variant) => (variant.size ?? "") === selection.size && (variant.color ?? "") === selection.color);
            const currentPrice = selectedVariant?.priceKobo ?? activeProduct.priceKobo;
            const currentStock = selectedVariant?.stock ?? activeProduct.stock;
            const selectedImage = activeProduct.images[selection.imageIndex] ?? activeProduct.images[0];
            const needsChoice = activeProduct.variants.length > 1 && !selectedVariant;
            const pairedProducts = slug === "sweep-feet"
              ? products.filter((product) => product.id !== activeProduct.id && product.stock > 0).slice(0, 4)
              : [];
            return (
              <div className="product-detail-backdrop" role="presentation" onClick={() => setActiveProduct(null)}>
                <section className="product-detail-modal" role="dialog" aria-modal="true" aria-label={activeProduct.name} onClick={(event) => event.stopPropagation()}>
                  <div className="product-detail-store-nav"><Link className="product-back-to-store" href={`/business/${slug}`} onClick={() => setActiveProduct(null)}>← BACK TO {businessName.toUpperCase()}</Link></div>
                  <button className="product-detail-close" type="button" onClick={() => setActiveProduct(null)} aria-label="Close product details">×</button>
                  <div className="product-detail-layout">
                    <div className="product-detail-gallery">
                      <div className="product-detail-main-image">
                        {selectedImage ? <img src={selectedImage.url} alt={selectedImage.altText ?? activeProduct.name} /> : <span className="catalog-no-image">Image coming soon</span>}
                      </div>
                      <div className="product-gallery-indicator" aria-label={`Photo ${selection.imageIndex + 1} of ${activeProduct.images.length || 1}`}>
                        <span className="product-gallery-dots">{activeProduct.images.map((image, index) => <button key={image.url + index} type="button" aria-label={`Show photo ${index + 1}`} className={selection.imageIndex === index ? "active" : ""} onClick={() => setProductSelections((current) => ({ ...current, [activeProduct.id]: { ...selection, imageIndex: index } }))} />)}</span>
                        <small>{selection.imageIndex + 1} / {activeProduct.images.length || 1}</small>
                      </div>
                      {activeProduct.images.length > 1 && <div className="product-detail-thumbnails">
                        {activeProduct.images.map((image, index) => <button type="button" key={image.url + index} className={selection.imageIndex === index ? "active" : ""} onClick={() => setProductSelections((current) => ({ ...current, [activeProduct.id]: { ...selection, imageIndex: index } }))} aria-label={"Show photo " + (index + 1)}><img src={image.url} alt={image.altText ?? (activeProduct.name + " photo " + (index + 1))} /></button>)}
                      </div>}
                    </div>
                    <div className="product-detail-copy">
                      {activeProduct.category && <small>{activeProduct.category.name}</small>}
                      <h2>{activeProduct.name}</h2>
                      <p className="product-full-description">{activeProduct.description}</p>
                      {sizes.length > 0 && <label className="product-option">Size
                        <select value={selection.size} onChange={(event) => setProductSelections((current) => ({ ...current, [activeProduct.id]: { ...selection, size: event.target.value } }))}>
                          <option value="">Choose size</option>
                          {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                        </select>
                      </label>}
                      {colors.length > 0 && <label className="product-option">Colour
                        <select value={selection.color} onChange={(event) => setProductSelections((current) => ({ ...current, [activeProduct.id]: { ...selection, color: event.target.value } }))}>
                          <option value="">Choose colour</option>
                          {colors.map((color) => <option key={color} value={color}>{color}</option>)}
                        </select>
                      </label>}
                      <strong className="product-detail-price">₦{(Number(currentPrice) / 100).toLocaleString("en-NG")}</strong>
                      <span className="product-stock-status">{currentStock > 0 ? "Available to order" : "Out of stock"}</span>
                      <div className="product-purchase-controls">
                        <div className="product-quantity-control" aria-label="Quantity">
                          <button type="button" aria-label="Decrease quantity" disabled={detailQuantity <= 1} onClick={() => setDetailQuantity((value) => Math.max(1, value - 1))}>−</button>
                          <span>{detailQuantity}</span>
                          <button type="button" aria-label="Increase quantity" disabled={detailQuantity >= currentStock} onClick={() => setDetailQuantity((value) => Math.min(currentStock, value + 1))}>＋</button>
                        </div>
                        <button className="cart-add-button" type="button" disabled={currentStock < 1 || needsChoice} onClick={() => { addItem({ businessSlug: slug, businessName, itemType: "product", itemId: activeProduct.id, variantId: selectedVariant?.id ?? null, sizeLabel: selectedVariant?.size ?? null, colorLabel: selectedVariant?.color ?? null, name: activeProduct.name, priceKobo: currentPrice, maxQuantity: currentStock, imageUrl: selectedImage?.url ?? null, quantity: detailQuantity }); setAddedMessage(activeProduct.name + " added to your cart."); setActiveProduct(null); }}>Add to Cart</button>
                      </div>
                      <button className="product-buy-now" type="button" disabled={currentStock < 1 || needsChoice} onClick={() => { addItem({ businessSlug: slug, businessName, itemType: "product", itemId: activeProduct.id, variantId: selectedVariant?.id ?? null, sizeLabel: selectedVariant?.size ?? null, colorLabel: selectedVariant?.color ?? null, name: activeProduct.name, priceKobo: currentPrice, maxQuantity: currentStock, imageUrl: selectedImage?.url ?? null, quantity: detailQuantity }); setActiveProduct(null); router.push("/cart"); }}>Buy Now</button>
                      <button className={`product-save-button ${savedProductIds.includes(activeProduct.id) ? "saved" : ""}`} type="button" onClick={() => setSavedProductIds((current) => current.includes(activeProduct.id) ? current.filter((id) => id !== activeProduct.id) : [...current, activeProduct.id])}>{savedProductIds.includes(activeProduct.id) ? "♥ SAVED" : "♡ SAVE"}</button>
                    </div>
                  </div>
                  {pairedProducts.length > 0 && (
                    <section className="product-pair-with">
                      <div className="product-pair-heading"><strong>PAIR WITH</strong><span>COMPLETE YOUR CLEANING KIT</span></div>
                      <div className="product-pair-rail">
                        {pairedProducts.map((product) => (
                          <button className="product-pair-card" type="button" key={product.id} onClick={() => setActiveProduct(product)}>
                            <span className="product-pair-image">{product.images[0] ? <img src={product.images[0].url} alt={product.images[0].altText ?? product.name} loading="lazy" /> : <span>Image coming soon</span>}</span>
                            <strong>{product.name}</strong>
                            <b>₦{(Number(product.priceKobo) / 100).toLocaleString("en-NG")}</b>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}
                </section>
              </div>
            );
          })()}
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
          {vehicles.length > 1 && (
            <div className="autos-rail-hint" aria-live="polite">
              <span>EXPLORE THE COLLECTION</span>
              <strong>Swipe or scroll horizontally to see more cars <span aria-hidden="true">→</span></strong>
            </div>
          )}
          <div className="autos-vehicle-grid autos-marketplace-rail" id="autos-vehicle-listings" ref={vehicleRailRef}>
            {filteredVehicles.map((vehicle) => {
              const image = vehicle.images.find((item) => item.url);
              const conditionLabel = vehicle.condition.replaceAll("_", " ");
              const enquiryText = `Hello, I am interested in the ${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? " " + vehicle.trim : ""}. Please share more details.`;
              const enquiryHref = whatsappNumber
                ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(enquiryText)}`
                : null;
              return (
                <article className="autos-vehicle-card autos-marketplace-card" key={vehicle.id}>
                  <button className="autos-vehicle-image-button autos-marketplace-image" type="button" onClick={() => { setActiveVehicleImageIndex(0); setActiveVehicle(vehicle); }} aria-label={`See details for ${vehicle.year} ${vehicle.make} ${vehicle.model}`}>
                    {image
                      ? <img src={image.url} alt={image.altText ?? (vehicle.year + " " + vehicle.make + " " + vehicle.model)} loading="lazy" decoding="async" />
                      : <span className="autos-vehicle-image-empty">Image coming soon</span>}
                    <span className="autos-marketplace-make">{vehicle.make}</span>
                  </button>
                  <div className="autos-vehicle-card-copy autos-marketplace-copy">
                    <h3>{vehicle.year} {vehicle.make} {vehicle.model}{vehicle.trim ? " " + vehicle.trim : ""}</h3>
                    <div className="autos-marketplace-tags">
                      <span>{conditionLabel}</span>
                      {vehicle.mileageKm !== null && <span>{vehicle.mileageKm.toLocaleString("en-NG")} kms</span>}
                      {vehicle.fuelType && <span>{vehicle.fuelType}</span>}
                      <span className="autos-marketplace-buy">🛒 Buy now</span>
                    </div>
                    <div className="autos-marketplace-card-footer">
                      <strong className="autos-vehicle-price">₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                      <button className="autos-marketplace-enquire" type="button" onClick={() => { if (enquiryHref) window.open(enquiryHref, "_blank", "noopener,noreferrer"); else setActiveVehicle(vehicle); }}>Enquire</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

            {filteredVehicles.map((vehicle) => (
              <article className="autos-vehicle-card" key={vehicle.id}>
                <button className="autos-vehicle-image-button" type="button" onClick={() => { setActiveVehicleImageIndex(0); setActiveVehicle(vehicle); }} aria-label={`See details for ${vehicle.year} ${vehicle.make} ${vehicle.model}`}>
                  {vehicle.images.find((image) => image.url)
                    ? <img src={vehicle.images.find((image) => image.url)!.url} alt={vehicle.images.find((image) => image.url)!.altText ?? (vehicle.year + " " + vehicle.make + " " + vehicle.model)} loading="lazy" decoding="async" />
                    : <span className="autos-vehicle-image-empty">Image coming soon</span>}
                </button>
                <div className="autos-vehicle-card-copy">
                  <small>{vehicle.condition.replaceAll("_", " ")}</small>
                  <h3>{vehicle.year} {vehicle.make} {vehicle.model}</h3>
                  {vehicle.trim && <p className="autos-vehicle-trim">{vehicle.trim}</p>}
                  <strong className="autos-vehicle-price">₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                  <button className="autos-vehicle-details-button" type="button" onClick={() => setActiveVehicle(vehicle)}>See Details <span>→</span></button>
                </div>
              </article>
            ))}
          </div>
          {vehicles.length > 1 && (
            <div className="autos-see-more-wrap">
              <button className="autos-see-more-button" type="button" onClick={() => { setMakeFilter(""); setTypeFilter(""); setYearFilter(""); setPriceFilter(""); vehicleRailRef.current?.scrollTo({ left: 0, behavior: "smooth" }); }} aria-controls="autos-vehicle-listings">
                SEE MORE CARS <span aria-hidden="true">→</span>
              </button>
              <p>Clear any filters and browse the complete vehicle collection.</p>
            </div>
          )}
          {showcaseVideo && (
            <section className="autos-showcase-video-wrap" id="autos-video-showcase">
              <div className="autos-showcase-video-heading"><p className="autos-kicker dark">THE YOU &amp; I AUTOS SHOWCASE</p><h3>See our cars <em>in action.</em></h3><p>Watch the vehicle showcase before exploring the available cars below.</p></div>
              <video className="autos-showcase-video" src={showcaseVideo} controls playsInline preload="metadata" aria-label="You & I Autos featured vehicle showcase video" />
              <a className="autos-showcase-discover" href={showcaseVideo} target="_blank" rel="noreferrer">DISCOVER <span>↗</span></a>
            </section>
          )}
          {activeVehicle && (
            <div className="autos-vehicle-detail-backdrop" role="presentation" onClick={() => setActiveVehicle(null)}>
              <section className="autos-vehicle-detail-modal" role="dialog" aria-modal="true" aria-label={`${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model} details`} onClick={(event) => event.stopPropagation()}>
                <button className="autos-vehicle-detail-close" type="button" onClick={() => setActiveVehicle(null)} aria-label="Close vehicle details">×</button>
                <div className="autos-vehicle-detail-image">
                  {activeVehicle.images.filter((image) => image.url)[activeVehicleImageIndex]
                    ? <img src={activeVehicle.images.filter((image) => image.url)[activeVehicleImageIndex].url} alt={activeVehicle.images.filter((image) => image.url)[activeVehicleImageIndex].altText ?? (activeVehicle.year + " " + activeVehicle.make + " " + activeVehicle.model + " view " + (activeVehicleImageIndex + 1))} />
                    : <span className="autos-vehicle-image-empty">Upload the four vehicle views to display the full gallery</span>}
                </div>
                {activeVehicle.images.filter((image) => image.url).length > 1 && (
                  <div className="autos-vehicle-detail-views" aria-label="Choose vehicle photo view">
                    {activeVehicle.images.filter((image) => image.url).slice(0, 4).map((image, index) => (
                      <button key={image.url + index} type="button" className={activeVehicleImageIndex === index ? "active" : ""} onClick={() => setActiveVehicleImageIndex(index)} aria-label={`Show vehicle view ${index + 1}`}>
                        <img src={image.url} alt={image.altText ?? (`Vehicle view ${index + 1}`)} />
                        <span>{["Front","Rear","Left side","Right side"][index]}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="autos-vehicle-detail-copy">
                  <small>{activeVehicle.condition.replaceAll("_", " ")}</small>
                  <h2>{activeVehicle.year} {activeVehicle.make} {activeVehicle.model} {activeVehicle.trim ?? ""}</h2>
                  <strong className="autos-vehicle-price">₦{(Number(activeVehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                  <p>{activeVehicle.description || "Contact our team for more information about this vehicle."}</p>
                  <dl className="autos-vehicle-specs">
                    <div><dt>Vehicle type</dt><dd>{activeVehicle.vehicleType || "—"}</dd></div>
                    <div><dt>Mileage</dt><dd>{activeVehicle.mileageKm !== null ? activeVehicle.mileageKm.toLocaleString() + " km" : "Not specified"}</dd></div>
                    <div><dt>Transmission</dt><dd>{activeVehicle.transmission || "Not specified"}</dd></div>
                    <div><dt>Fuel type</dt><dd>{activeVehicle.fuelType || "Not specified"}</dd></div>
                    <div><dt>Exterior colour</dt><dd>{activeVehicle.exteriorColor || "Not specified"}</dd></div>
                  </dl>
                  <a className="autos-vehicle-details-enquire" href={whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello, I am interested in the ${activeVehicle.year} ${activeVehicle.make} ${activeVehicle.model}${activeVehicle.trim ? " " + activeVehicle.trim : ""}. Please share more details.`)}` : "#enquiry"} target="_blank" rel="noreferrer">Enquire about this car <span>↗</span></a>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {showQuickBooking && <div className="enquiry-block quick-contact-block" id="enquiry">
        <div className="enquiry-intro">
          <p className="eyebrow dark"><span /> QUICK BOOKING</p>
          <h2>Ready to get started?</h2>
          <p>No lengthy forms. Contact the right business team directly on WhatsApp and tell them what you need.</p>
          {whatsappHref ? <a className="gold-btn" href={whatsappHref} target="_blank" rel="noreferrer">Book or enquire on WhatsApp ↗</a> : <p className="experience-muted">Contact details for this business will be available shortly.</p>}
        </div>
      </div>}
    </section>
  );
}
