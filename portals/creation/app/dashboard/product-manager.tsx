"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Variant = { size: string; color: string; price: string; stock: string };
type SavedVariant = { id: string; size: string | null; color: string | null; stock: number };
type Product = { id: string; name: string; sku: string; description: string; price: number; images: string[]; variants: SavedVariant[]; stock: number; isActive: boolean };

const inputStyle: React.CSSProperties = { width: "100%", padding: "12px 13px", border: "1px solid #d8d8d3", borderRadius: 9, fontSize: 15, boxSizing: "border-box", background: "#fff" };

export default function ProductManager({ products, categories }: { products: Product[]; categories: string[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [variants, setVariants] = useState<Variant[]>([{ size: "", color: "", price: "", stock: "0" }]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [stockDrafts, setStockDrafts] = useState<Record<string, Record<string, string>>>({});
  const [savingStock, setSavingStock] = useState<string | null>(null);
  const [stockMessage, setStockMessage] = useState<Record<string, string>>({});
  const [imageFiles, setImageFiles] = useState<Record<string, FileList | null>>({});
  const [savingImages, setSavingImages] = useState<string | null>(null);
  const [imageMessage, setImageMessage] = useState<Record<string, string>>({});
  const [deletingProduct, setDeletingProduct] = useState<string | null>(null);
  const [deleteMessage, setDeleteMessage] = useState<Record<string, string>>({});

  function updateVariant(index: number, key: keyof Variant, value: string) {
    setVariants(current => current.map((v, i) => i === index ? { ...v, [key]: value } : v));
  }

  function stockValue(product: Product, variant: SavedVariant) {
    return stockDrafts[product.id]?.[variant.id] ?? String(variant.stock);
  }

  async function saveStock(product: Product) {
    setSavingStock(product.id);
    setStockMessage(current => ({ ...current, [product.id]: "" }));
    try {
      const variantStocks = product.variants.map(variant => ({
        id: variant.id,
        stock: Number(stockValue(product, variant))
      }));
      if (variantStocks.some(v => !Number.isSafeInteger(v.stock) || v.stock < 0)) {
        throw new Error("Enter a whole number of zero or more for every stock quantity.");
      }
      const response = await fetch(`/api/products/${product.id}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantStocks })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Stock could not be updated.");
      setStockMessage(current => ({ ...current, [product.id]: "Stock updated successfully." }));
      setStockDrafts(current => {
        const next = { ...current };
        delete next[product.id];
        return next;
      });
      router.refresh();
    } catch (e) {
      setStockMessage(current => ({ ...current, [product.id]: e instanceof Error ? e.message : "Stock update failed." }));
    } finally {
      setSavingStock(null);
    }
  }

  async function deleteDraftProduct(product: Product) {
    if (product.isActive) return;
    const confirmed = window.confirm(`Delete the draft product “${product.name}” (SKU: ${product.sku})? This removes this draft listing and its attached photos/options. It will not affect other products.`);
    if (!confirmed) return;
    setDeletingProduct(product.id);
    setDeleteMessage(current => ({ ...current, [product.id]: "" }));
    try {
      const response = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Draft product could not be deleted.");
      setDeleteMessage(current => ({ ...current, [product.id]: "Draft product deleted." }));
      router.refresh();
    } catch (e) {
      setDeleteMessage(current => ({ ...current, [product.id]: e instanceof Error ? e.message : "Draft deletion failed." }));
    } finally {
      setDeletingProduct(null);
    }
  }

  async function saveProductImages(product: Product) {
    const selected = imageFiles[product.id];
    if (!selected || selected.length < 1 || selected.length > 4) {
      setImageMessage(current => ({ ...current, [product.id]: "Select 1 to 4 replacement pictures." }));
      return;
    }
    setSavingImages(product.id);
    setImageMessage(current => ({ ...current, [product.id]: "" }));
    try {
      const imageUrls: string[] = [];
      for (const file of Array.from(selected)) {
        const form = new FormData();
        form.append("file", file);
        const response = await fetch("/api/uploads", { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Image upload failed.");
        imageUrls.push(result.url);
      }
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: imageUrls })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Product pictures could not be updated.");
      setImageMessage(current => ({ ...current, [product.id]: "Product pictures updated. The existing product listing was kept." }));
      setImageFiles(current => ({ ...current, [product.id]: null }));
      router.refresh();
    } catch (e) {
      setImageMessage(current => ({ ...current, [product.id]: e instanceof Error ? e.message : "Picture update failed." }));
    } finally {
      setSavingImages(null);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setMessage("");
    if (!files || files.length < 1 || files.length > 4) { setError("Please select 1 to 4 product pictures."); return; }
    setBusy(true);
    try {
      const imageUrls: string[] = [];
      for (const file of Array.from(files)) {
        const form = new FormData(); form.append("file", file);
        const response = await fetch("/api/uploads", { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Image upload failed.");
        imageUrls.push(result.url);
      }
      const response = await fetch("/api/products", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, sku, category, images: imageUrls, variants: variants.map(v => ({ ...v, price: Number(v.price), stock: Number(v.stock) })) })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save product.");
      setMessage("Product saved successfully.");
      setName(""); setDescription(""); setSku(""); setCategory(""); setFiles(null);
      setVariants([{ size: "", color: "", price: "", stock: "0" }]);
      const picker = document.getElementById("product-images") as HTMLInputElement | null;
      if (picker) picker.value = "";
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setBusy(false); }
  }

  return <div style={{ display: "grid", gap: 24 }}>
    <section style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 16, padding: 22 }}>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ margin: 0, fontSize: 22 }}>Add a product</h2>
        <p style={{ color: "#686860", marginBottom: 0 }}>Add product details, 1–4 photos (depending on the product), and as many size/colour price options as needed.</p>
      </div>
      <form onSubmit={submit} style={{ display: "grid", gap: 16 }}>
        <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Product name<input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Luxury accent chair" style={inputStyle} /></label>
        <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Description<textarea required value={description} onChange={e => setDescription(e.target.value)} rows={3} placeholder="Describe the product" style={inputStyle} /></label>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 14 }}>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>SKU / product code<input required value={sku} onChange={e => setSku(e.target.value)} placeholder="e.g. CHAIR-001" style={inputStyle} /></label>
          <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Category<input list="creation-categories" value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. Furniture" style={inputStyle} /><datalist id="creation-categories">{categories.map(c => <option key={c} value={c} />)}</datalist></label>
        </div>
        <label style={{ display: "grid", gap: 7, fontWeight: 600 }}>Product pictures (1–4 images)<input id="product-images" required type="file" accept="image/*" multiple onChange={e => setFiles(e.target.files)} style={{ ...inputStyle, padding: 9 }} /><span style={{ color: "#777", fontSize: 12, fontWeight: 400 }}>Upload 1 to 4 pictures. Maximum 8 MB each. JPG, PNG or WebP recommended. {files ? `${files.length} selected` : ""}</span></label>
        <div style={{ borderTop: "1px solid #eee", paddingTop: 16 }}>
          <h3 style={{ margin: "0 0 6px" }}>Size, colour, price and stock</h3>
          <p style={{ color: "#777", fontSize: 13, marginTop: 0 }}>Each option can have its own price and available quantity. Leave size or colour blank if it does not apply.</p>
          <div style={{ display: "grid", gap: 12 }}>
            {variants.map((v, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 9, padding: 12, background: "#f7f7f5", borderRadius: 10 }}>
              <input aria-label="Size" placeholder="Size (e.g. Large)" value={v.size} onChange={e => updateVariant(i,"size",e.target.value)} style={inputStyle} />
              <input aria-label="Colour" placeholder="Colour (e.g. Black)" value={v.color} onChange={e => updateVariant(i,"color",e.target.value)} style={inputStyle} />
              <input aria-label="Price in naira" required type="number" min="1" step="0.01" placeholder="Price (₦)" value={v.price} onChange={e => updateVariant(i,"price",e.target.value)} style={inputStyle} />
              <input aria-label="Stock quantity" type="number" min="0" step="1" placeholder="Stock quantity" value={v.stock} onChange={e => updateVariant(i,"stock",e.target.value)} style={inputStyle} />
              {variants.length > 1 && <button type="button" onClick={() => setVariants(current => current.filter((_,j) => j !== i))} style={{ border: 0, background: "transparent", color: "#a33", justifySelf: "start" }}>Remove option</button>}
            </div>)}
          </div>
          <button type="button" onClick={() => setVariants(v => [...v, { size: "", color: "", price: "", stock: "0" }])} style={{ marginTop: 12, padding: "10px 14px", background: "#f1f1ed", border: "1px solid #ddd", borderRadius: 8, fontWeight: 600 }}>+ Add another size / colour option</button>
        </div>
        {error && <p role="alert" style={{ color: "#a32121", margin: 0 }}>{error}</p>}
        {message && <p role="status" style={{ color: "#176b3a", margin: 0 }}>{message}</p>}
        <button disabled={busy} type="submit" style={{ background: "#171717", color: "#fff", border: 0, borderRadius: 9, padding: "14px 18px", fontSize: 15, fontWeight: 700, cursor: busy ? "wait" : "pointer" }}>{busy ? "Saving product and uploading pictures…" : "Save product"}</button>
      </form>
    </section>
    <section id="inventory" style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 16, padding: 22 }}>
      <h2 style={{ marginTop: 0 }}>Stock inventory · Your products ({products.length})</h2>
      {products.length === 0 ? <p style={{ color: "#777" }}>No products added yet. Your saved products will appear here.</p> :
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
          {products.map(p => <article key={p.id} style={{ border: "1px solid #eee", borderRadius: 12, overflow: "hidden" }}>
            {p.images[0] ? <img src={p.images[0]} alt={p.name} style={{ width: "100%", height: 220, objectFit: "contain", display: "block", background: "#f7f6f2", padding: 12 }} /> : null}
            <div style={{ padding: 13 }}><strong>{p.name}</strong><p style={{ color: "#666", fontSize: 13, margin: "6px 0" }}>SKU: {p.sku}</p>{!p.isActive && <p style={{ display: "inline-block", margin: "0 0 10px", padding: "5px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: "#fff3df", color: "#8a5b16" }}>DRAFT · NOT VISIBLE TO CUSTOMERS</p>}<strong>From ₦{(p.price / 100).toLocaleString("en-NG")}</strong><p style={{ color: "#666", fontSize: 13, marginBottom: 10 }}>{p.variants.length} options · {p.images.length} photos · {p.stock.toLocaleString("en-NG")} total in stock</p><p style={{ display: "inline-block", margin: "0 0 10px", padding: "5px 9px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: p.stock > 0 ? "#eaf5ec" : "#fff0ef", color: p.stock > 0 ? "#236b38" : "#a32121" }}>{p.stock > 0 ? "IN STOCK" : "OUT OF STOCK"}</p>
              <div style={{ borderTop: "1px solid #eee", paddingTop: 10, display: "grid", gap: 9 }}>
                {!p.isActive && <div style={{ display: "grid", gap: 7, marginBottom: 8 }}><button type="button" disabled={deletingProduct === p.id} onClick={() => deleteDraftProduct(p)} style={{ background: "#fff", color: "#a32121", border: "1px solid #d9a5a5", borderRadius: 8, padding: "11px 12px", fontWeight: 700, cursor: "pointer" }}>{deletingProduct === p.id ? "Deleting draft…" : "Delete draft product"}</button>{deleteMessage[p.id] && <p role="status" style={{ margin: 0, color: deleteMessage[p.id].includes("deleted") ? "#176b3a" : "#a32121", fontSize: 12 }}>{deleteMessage[p.id]}</p>}</div>}<strong style={{ fontSize: 13 }}>Change product pictures</strong>
                <input aria-label={`Replacement pictures for ${p.name}`} type="file" accept="image/*" multiple onChange={e => setImageFiles(current => ({ ...current, [p.id]: e.target.files }))} style={{ ...inputStyle, padding: 9 }} />
                <span style={{ color: "#777", fontSize: 12 }}>Choose 1–4 new photos. This updates the pictures on this product; it does not create another product listing.</span>
                <button type="button" disabled={savingImages === p.id || !imageFiles[p.id]?.length} onClick={() => saveProductImages(p)} style={{ background: "#6a542e", color: "#fff", border: 0, borderRadius: 8, padding: "10px 12px", fontWeight: 700, cursor: "pointer" }}>{savingImages === p.id ? "Updating pictures…" : "Update existing product pictures"}</button>
                {imageMessage[p.id] && <p role="status" style={{ margin: 0, color: imageMessage[p.id].includes("updated") ? "#176b3a" : "#a32121", fontSize: 12 }}>{imageMessage[p.id]}</p>}
                <strong style={{ fontSize: 13, marginTop: 8 }}>Manage stock</strong>
                {p.variants.map(variant => <label key={variant.id} style={{ display: "grid", gridTemplateColumns: "1fr 92px", alignItems: "center", gap: 8, fontSize: 12, color: "#555" }}>
                  <span>{[variant.size, variant.color].filter(Boolean).join(" · ") || "Standard option"}</span>
                  <input aria-label={"Stock for " + p.name + " " + (variant.size ?? "") + " " + (variant.color ?? "")} type="number" min="0" step="1" value={stockValue(p, variant)} onChange={e => setStockDrafts(current => ({ ...current, [p.id]: { ...current[p.id], [variant.id]: e.target.value } }))} style={{ ...inputStyle, padding: "8px 9px", fontSize: 13 }} />
                </label>)}
                <button type="button" disabled={savingStock === p.id || p.variants.length === 0} onClick={() => saveStock(p)} style={{ background: "#171717", color: "#fff", border: 0, borderRadius: 8, padding: "10px 12px", fontWeight: 700, cursor: "pointer" }}>{savingStock === p.id ? "Saving stock…" : "Save stock changes"}</button>
                {stockMessage[p.id] && <p role="status" style={{ margin: 0, color: stockMessage[p.id].includes("successfully") ? "#176b3a" : "#a32121", fontSize: 12 }}>{stockMessage[p.id]}</p>}
              </div></div>
          </article>)}
        </div>}
    </section>
  </div>;
}
