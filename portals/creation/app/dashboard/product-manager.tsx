"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Variant = { size: string; color: string; price: string; stock: string };
type Product = { id: string; name: string; sku: string; description: string; price: number; images: string[]; variants: number; stock: number };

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

  function updateVariant(index: number, key: keyof Variant, value: string) {
    setVariants(current => current.map((v, i) => i === index ? { ...v, [key]: value } : v));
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
    <section style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 16, padding: 22 }}>
      <h2 style={{ marginTop: 0 }}>Your products ({products.length})</h2>
      {products.length === 0 ? <p style={{ color: "#777" }}>No products added yet. Your saved products will appear here.</p> :
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
          {products.map(p => <article key={p.id} style={{ border: "1px solid #eee", borderRadius: 12, overflow: "hidden" }}>
            {p.images[0] ? <img src={p.images[0]} alt={p.name} style={{ width: "100%", height: 160, objectFit: "cover" }} /> : null}
            <div style={{ padding: 13 }}><strong>{p.name}</strong><p style={{ color: "#666", fontSize: 13, margin: "6px 0" }}>SKU: {p.sku}</p><strong>From ₦{(p.price / 100).toLocaleString("en-NG")}</strong><p style={{ color: "#666", fontSize: 13, marginBottom: 0 }}>{p.variants} options · {p.images.length} photos · {p.stock} in stock</p></div>
          </article>)}
        </div>}
    </section>
  </div>;
}
