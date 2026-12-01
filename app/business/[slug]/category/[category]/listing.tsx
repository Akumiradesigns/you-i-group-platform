"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/components/cart-provider";

export type CategoryProduct = {
  id: string; sku: string; name: string; description: string; priceKobo: string; stock: number;
  images: { url: string; altText: string | null }[];
  variants: { id: string; sku: string; size: string | null; color: string | null; priceKobo: string; stock: number }[];
};

type SavedProduct = { key: string; businessSlug: string; businessName: string; productId: string; name: string; priceKobo: string; imageUrl: string | null };

export default function CategoryListing({ businessName, businessSlug, products, categoryName }: {
  businessName: string; businessSlug: string; products: CategoryProduct[]; categoryName: string;
}) {
  const { addItem, count } = useCart();
  const [active, setActive] = useState<CategoryProduct | null>(null);
  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [notice, setNotice] = useState("");
  const [quantity, setQuantity] = useState(1);

  const selectedVariant = active?.variants.length === 1 ? active.variants[0] : active?.variants.find((variant) => (variant.size ?? "") === size && (variant.color ?? "") === color);
  const sizes = Array.from(new Set((active?.variants ?? []).map((variant) => variant.size).filter((value): value is string => Boolean(value))));
  const colors = Array.from(new Set((active?.variants ?? []).map((variant) => variant.color).filter((value): value is string => Boolean(value))));
  const price = selectedVariant?.priceKobo ?? active?.priceKobo ?? "0";
  const stock = selectedVariant?.stock ?? active?.stock ?? 0;
  const needsChoice = Boolean(active && active.variants.length > 1 && !selectedVariant);

  function openProduct(product: CategoryProduct) {
    setActive(product); setImageIndex(0); setSize(""); setColor(""); setNotice(""); setQuantity(1);
  }
  function saveToWishlist(product: CategoryProduct) {
    const key = businessSlug + ":" + product.id;
    const saved: SavedProduct = { key, businessSlug, businessName, productId: product.id, name: product.name, priceKobo: product.priceKobo, imageUrl: product.images[0]?.url ?? null };
    try {
      const current = JSON.parse(localStorage.getItem("you-i-group-wishlist-v1") || "[]") as SavedProduct[];
      if (!current.some(item => item.key === key)) localStorage.setItem("you-i-group-wishlist-v1", JSON.stringify([...current, saved]));
      setNotice(product.name + " saved to your wishlist.");
    } catch { setNotice("We couldn't save this item. Please try again."); }
  }

  return (
    <>
      <div className="creation-category-cartbar"><Link href="/cart">View Cart <span>{count}</span> →</Link></div>
      <section className="creation-category-list" aria-label={categoryName + " products"}>
        {products.length === 0 ? <p className="creation-category-empty">There are no products in this collection yet. Please check back soon.</p> : products.map((product) => (
          <button className="creation-category-product" key={product.id} type="button" onClick={() => openProduct(product)}>
            <span className="creation-category-product-image">
              {product.images[0] ? <img src={product.images[0].url} alt={product.images[0].altText ?? product.name} /> : <span>Image coming soon</span>}
            </span>
            <span className="creation-category-product-copy">
              <strong>{product.name}</strong>
              <b>₦{(Number(product.priceKobo) / 100).toLocaleString("en-NG")}</b>
              <small className="creation-category-stock">{product.stock > 0 ? "Available to order" : "Out of stock"}</small>
              <span className="creation-category-cta">View Product &amp; Add to Cart <span aria-hidden="true">→</span></span>
            </span>
          </button>
        ))}
      </section>
      {active && (
        <div className="creation-product-modal-backdrop" role="presentation" onClick={() => setActive(null)}>
          <section className="creation-product-modal" role="dialog" aria-modal="true" aria-label={active.name} onClick={(event) => event.stopPropagation()}>
            <button className="creation-product-modal-close" type="button" onClick={() => setActive(null)} aria-label="Close details">×</button>
            <div className="creation-product-modal-image">
              {active.images[imageIndex] ? <img src={active.images[imageIndex].url} alt={active.images[imageIndex].altText ?? active.name} /> : <span>Image coming soon</span>}
              {active.images.length > 1 && <div className="creation-product-modal-thumbs">{active.images.map((image, index) => <button type="button" key={image.url + index} onClick={() => setImageIndex(index)} className={imageIndex === index ? "active" : ""}><img src={image.url} alt={image.altText ?? active.name} /></button>)}</div>}
            </div>
            <div className="creation-product-modal-copy">
              <small>{categoryName}</small><h2>{active.name}</h2><p>{active.description}</p>
              {sizes.length > 0 && <label>Size<select value={size} onChange={(event) => setSize(event.target.value)}><option value="">Choose size</option>{sizes.map((value) => <option key={value}>{value}</option>)}</select></label>}
              {colors.length > 0 && <label>Colour<select value={color} onChange={(event) => setColor(event.target.value)}><option value="">Choose colour</option>{colors.map((value) => <option key={value}>{value}</option>)}</select></label>}
              <strong className="creation-product-modal-price">₦{(Number(price) / 100).toLocaleString("en-NG")}</strong>
              <small>{stock > 0 ? "Available to order" : "Out of stock"}</small>
              <div className="creation-product-quantity" aria-label="Quantity">
                <span>Quantity</span>
                <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button>
                <strong>{quantity}</strong>
                <button type="button" aria-label="Increase quantity" disabled={quantity >= stock} onClick={() => setQuantity((value) => Math.min(stock, value + 1))}>+</button>
              </div>
              <button className="creation-product-add" type="button" disabled={stock < 1 || needsChoice} onClick={() => { addItem({ businessSlug, businessName, itemType: "product", itemId: active.id, variantId: selectedVariant?.id ?? null, sizeLabel: selectedVariant?.size ?? null, colorLabel: selectedVariant?.color ?? null, name: active.name, priceKobo: price, maxQuantity: stock, imageUrl: active.images[imageIndex]?.url ?? null, quantity }); setNotice(active.name + " added to your cart."); setActive(null); }}>Add to Cart</button>
              <button className="creation-product-wishlist" type="button" onClick={() => saveToWishlist(active)}>♡ Save to Wishlist</button>
            </div>
          </section>
        </div>
      )}
      {notice && <p className="creation-category-notice" role="status">{notice}</p>}
    </>
  );
}
