"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-provider";
import { getBusiness } from "@/lib/businesses";

type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  priceKobo: string;
  stock: number;
  category: { name: string; slug: string } | null;
  images: { url: string; altText: string | null }[];
  videos: { url: string; fileName: string; contentType: string }[];
  variants: { id: string; sku: string; size: string | null; color: string | null; priceKobo: string; stock: number }[];
};

type Category = { id: string; name: string; slug: string };

type Vehicle = {
  id: string; make: string; model: string; year: number; trim: string | null;
  vehicleType: string; mileageKm: number | null; condition: string; priceKobo: string;
  description: string; transmission: string | null; fuelType: string | null;
  exteriorColor: string | null; images: { url: string; altText: string | null }[];
};

type CreationProject = { id: string; title: string; service: string; description?: string | null; location?: string | null; media: { id: string; fileName: string; contentType: string; url: string }[] };
type SweepFeetJob = { id: string; serviceName: string; createdAt: string; media: { id: string; fileName: string; contentType: string; url: string }[] };

type Props = {
  creationProjects?: CreationProject[];\n  sweepFeetJobs?: SweepFeetJob[];
  slug: string;
  businessName: string;
  mode: "commerce-and-services" | "services" | "vehicles" | "projects";
  services: string[];
  whatsappNumber?: string;
  showQuickBooking?: boolean;
};

export default function BusinessExperience({ slug, businessName, mode, services, whatsappNumber, showQuickBooking = true, creationProjects = [], sweepFeetJobs = [] }: Props) {
  const { addItem, items } = useCart();
  const count = items.filter((item) => item.businessSlug === slug).reduce((total, item) => total + item.quantity, 0);
  const businessCopy = getBusiness(slug);
  const businessBookingEyebrow = businessCopy?.bookingEyebrow ?? "BUSINESS CONSULTATION";
  const businessBookingTitle = businessCopy?.bookingTitle ?? "Let’s discuss what you need.";
  const businessBookingDescription = businessCopy?.bookingDescription ?? "Tell us a little about your requirements and our team will guide you through the next step.";
  const businessBookingButton = businessCopy?.bookingButton ?? "Contact the Team";
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [productSelections, setProductSelections] = useState<Record<string, { size: string; color: string; imageIndex: number }>>({});
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [addedMessage, setAddedMessage] = useState("");
  const [savedProductIds, setSavedProductIds] = useState<string[]>([]);
  // Preserve the original seven Creation collections and their exact display order
  // even when the catalogue API has not returned category records yet.
  const creationCategoryDefaults: Category[] = [
    { id: "creation-furniture", name: "Furniture", slug: "furniture" },
    { id: "creation-curtains", name: "Curtains & Soft Furnishings", slug: "curtains-soft-furnishings" },
    { id: "creation-lighting", name: "Lighting & Chandeliers", slug: "lighting-chandeliers" },
    { id: "creation-decor", name: "Decor Pieces", slug: "decor-pieces" },
    { id: "creation-sculptures", name: "Sculptures", slug: "sculptures" },
    { id: "creation-fluted", name: "Fluted Walls & Panels", slug: "fluted-walls-panels" },
    { id: "creation-appliances", name: "Home Appliances", slug: "home-appliances" }
  ];
  const creationDisplayCategories = creationCategoryDefaults.map((fallback) =>
    categories.find((category) => category.slug === fallback.slug) ?? fallback
  );

  useEffect(() => { setDetailQuantity(1); }, [activeProduct?.id]);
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
      {mode === "commerce-and-services" && <div className="cart-shortcut"><Link href={`/cart?business=${slug}`}>Shopping cart ({count}) ↗</Link></div>}
      {mode === "commerce-and-services" && (
        <div className={slug === "sweep-feet" ? "catalog-block creation-catalog-block sweep-feet-catalog-block" : "catalog-block creation-catalog-block"}>
          <p className="eyebrow dark"><span /> PRODUCT CATALOGUE</p>
          <h2>Explore our products.</h2>
          {catalogState === "loading" && <p className="experience-muted">Loading available products…</p>}
          {catalogState === "error" && <p className="experience-muted">The product catalogue is temporarily unavailable. Please try again shortly.</p>}
          {catalogState === "empty" && slug !== "sweep-feet" && slug !== "creation" && <p className="experience-muted">Products will appear here as they are added to this business catalogue.</p>}
          {(slug === "creation" || catalogState === "ready" || (slug === "sweep-feet" && catalogState === "empty")) && (
            <div className="creation-home-collections">
              {(slug === "sweep-feet" ? ["cleaning-chemicals", "cleaning-machines", "cleaning-equipment"].map((categorySlug) => categories.find((item) => item.slug === categorySlug) ?? ({ id: categorySlug, name: categorySlug === "cleaning-chemicals" ? "Cleaning Chemicals" : categorySlug === "cleaning-machines" ? "Cleaning Machines" : "Cleaning Equipment", slug: categorySlug })) : slug === "creation" ? creationDisplayCategories : categories).map((category, index) => {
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
                      <Link className="creation-feature-link" href={`/business/${slug}/category/${category.slug}`} aria-label={`Discover more in ${category.name}`}>
                        {featureImage ? <img className="creation-feature-photo" src={featureImage} alt={category.name} loading="lazy" decoding="async" /> : <span className="creation-feature-photo creation-feature-photo-empty" />}
                        <span className="creation-feature-shade" />
                        <span className="creation-feature-copy">
                          <small>DISCOVER THE COLLECTION</small>
                          <strong>{category.name}</strong>
                          <span className="creation-category-action">Discover More <b>→</b></span>
                        </span>
                      </Link>
                    ) : (
                      <div className="creation-category-heading">
                        <div><p className="creation-category-kicker">COLLECTION 0{index + 1}</p><h3>{category.name}</h3></div>
                      </div>
                    )}
                    {!featured && (
                      <>
                      <div className="creation-product-rail creation-product-grid">
                        {categoryProducts.slice(0, 8).map((product) => {
                          const firstImage = product.images[0];
                          return (
                            <article className="creation-rail-card" key={product.id}>
                              <button className="creation-product-image-open" type="button" onClick={() => setActiveProduct(product)} aria-label={"View " + product.name}>
                                <span className="creation-rail-image">
                                  {firstImage ? <img src={firstImage.url} alt={firstImage.altText ?? product.name} loading="lazy" decoding="async" /> : <span className="catalog-no-image">Image coming soon</span>}
                                </span>
                              </button>
                              <div className="creation-rail-copy">
                                <div className="creation-product-info">
                                  <strong>{product.name}</strong>
                                  <b>₦{(Number(product.priceKobo) / 100).toLocaleString("en-NG")}</b>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                        {categoryProducts.length === 0 && <p className="creation-empty-category">New pieces in this collection will appear here soon.</p>}
                      </div>
                      <Link className="creation-category-shop-bottom" href={`/business/${slug}/category/${category.slug}`}>See More <b>→</b></Link>
                      </>
                    )}
                  </section>
                );
              })}
              <Link className="creation-shop-all" href={`/business/${slug}/category/all`}>Shop All Products <span>Explore all seven collections</span><b>→</b></Link>
              {slug === "creation" && <section className="creation-project-gallery" id="creation-project-gallery" aria-labelledby="creation-project-gallery-title">
                <div className="creation-project-gallery-heading">
                  <div className="creation-project-gallery-title">
                    <p className="landing-eyebrow">YOU &amp; I CREATION / OUR WORK</p>
                    <h2 id="creation-project-gallery-title">Our Projects</h2>
                  </div>
                  <p className="creation-project-gallery-intro">A collection of spaces shaped with considered design, thoughtful details and a clear sense of place.</p>
                </div>
                {creationProjects.length > 0 ? (
                  <div className="creation-project-grid">
                    {creationProjects.map((project) => (
                      <article className="creation-project-card" key={project.id}>
                        <div className={project.media.length === 1 ? "creation-project-media creation-project-media-single" : "creation-project-media"}>
                          {project.media.map((item) => (
                            <div className={item.contentType.startsWith("video/") ? "creation-project-media-item creation-project-video-item" : "creation-project-media-item"} key={item.id}>
                              {item.contentType.startsWith("video/") ? <video className="creation-project-video" src={item.url} autoPlay muted loop playsInline controls={false} preload="auto" aria-label={project.title + " project video"} /> : <img src={item.url} alt={project.title + " — You & I Creation"} loading="lazy" decoding="async" />}
                            </div>
                          ))}
                        </div>
                        <div className="creation-project-caption">
                          <div className="creation-project-name-row">
                            <h3>{project.title}</h3>
                            <span>{project.service}</span>
                          </div>
                          {project.location && <p className="creation-project-location">{project.location}</p>}
                          {project.description && <p className="creation-project-description">{project.description}</p>}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="creation-project-empty">
                    <span>PROJECT PORTFOLIO</span>
                    <h3>New spaces. Thoughtfully considered.</h3>
                    <p>Our completed interior design, decoration, space planning and renovation projects will be showcased here.</p>
                  </div>
                )}
              </section>}
              {slug === "sweep-feet" && <section className="creation-project-gallery sweep-feet-job-gallery" id="sweep-feet-job-gallery" aria-labelledby="sweep-feet-job-gallery-title">
                <div className="creation-project-gallery-heading">
                  <div className="creation-project-gallery-title">
                    <p className="landing-eyebrow">SWEEP FEET / OUR WORK</p>
                    <h2 id="sweep-feet-job-gallery-title">Our Cleaning Projects</h2>
                  </div>
                  <p className="creation-project-gallery-intro">A look at the cleaning work we deliver across homes, workplaces and commercial spaces.</p>
                </div>
                {sweepFeetJobs.length > 0 ? (
                  <div className="creation-project-grid">
                    {sweepFeetJobs.map((job) => (
                      <article className="creation-project-card" key={job.id}>
                        <div className={job.media.length === 1 ? "creation-project-media creation-project-media-single" : "creation-project-media"}>
                          {job.media.map((item) => (
                            <div className={item.contentType.startsWith("video/") ? "creation-project-media-item creation-project-video-item" : "creation-project-media-item"} key={item.id}>
                              {item.contentType.startsWith("video/") ? <video className="creation-project-video" src={item.url} controls playsInline preload="metadata" aria-label={job.serviceName + " cleaning job video"} /> : <img src={item.url} alt={job.serviceName + " completed cleaning work"} loading="lazy" decoding="async" />}
                            </div>
                          ))}
                        </div>
                        <div className="creation-project-caption">
                          <div className="creation-project-name-row"><h3>{job.serviceName}</h3><span>COMPLETED JOB</span></div>
                          <p className="creation-project-location">{new Date(job.createdAt).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}</p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="creation-project-empty">
                    <span>SWEEP FEET / PROJECT GALLERY</span>
                    <h3>Clean spaces. Work you can see.</h3>
                    <p>Photos and videos from completed cleaning jobs will be showcased here.</p>
                  </div>
                )}
              </section>}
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
                      {activeProduct.videos?.map((video) => <video key={video.url} src={video.url} controls playsInline preload="metadata" aria-label={video.fileName} style={{display:"block",width:"100%",height:"auto",maxHeight:"none",objectFit:"contain",aspectRatio:"auto",marginTop:12,borderRadius:12,background:"#111"}} />)}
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
          {slug !== "creation" && <p className="experience-muted">Online cart and checkout will be enabled after the secure order and payment services are configured.</p>}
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
          <div className="autos-vehicle-grid">
            {filteredVehicles.map((vehicle) => (
              <article className="autos-vehicle-card" key={vehicle.id}>
                {vehicle.images[0] && <img src={vehicle.images[0].url} alt={vehicle.images[0].altText ?? (vehicle.year + " " + vehicle.make + " " + vehicle.model)} loading="lazy" decoding="async" />}
                <div className="catalog-card-copy">
                  <small>{vehicle.condition.replaceAll("_", " ")}</small>
                  <h3>{vehicle.year} {vehicle.make} {vehicle.model} {vehicle.trim ?? ""}</h3>
                  <p>{vehicle.description}</p>
                  <strong>₦{(Number(vehicle.priceKobo) / 100).toLocaleString("en-NG")}</strong>
                  <span>{[vehicle.vehicleType, vehicle.mileageKm ? vehicle.mileageKm.toLocaleString() + " km" : "", vehicle.transmission, vehicle.fuelType, vehicle.exteriorColor].filter(Boolean).join(" · ")}</span>
                  <a className="autos-vehicle-enquire" href={whatsappNumber ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hello, I am interested in the ${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? " " + vehicle.trim : ""}. Please share more details.`)}` : "#enquiry"} target="_blank" rel="noreferrer">Enquire about this car <span>↗</span></a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {showQuickBooking && <div className="enquiry-block quick-contact-block" id="enquiry">
        <div className="enquiry-intro">
          <p className="eyebrow dark"><span /> {businessBookingEyebrow}</p>
          <h2>{businessBookingTitle}</h2>
          <p>{businessBookingDescription}</p>
          {whatsappHref ? <a className="gold-btn" href={whatsappHref} target="_blank" rel="noreferrer">{businessBookingButton} ↗</a> : <p className="experience-muted">Contact details for this business will be available shortly.</p>}
        </div>
      </div>}
    </section>
  );
}
