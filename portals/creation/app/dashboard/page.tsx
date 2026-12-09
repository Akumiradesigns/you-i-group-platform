import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";
import SignOutButton from "./sign-out-button";
import ProductManager from "./product-manager";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");

  const allowedEmails = (process.env.CREATION_ADMIN_EMAILS || "")
    .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const email = session.user.email?.toLowerCase() || "";
  if (!allowedEmails.includes(email)) {
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>This account is signed in but has not been granted access to the You &amp; I Creation portal.</p></main>;
  }

  let products: { id: string; name: string; sku: string; description: string; price: number; images: string[]; variants: { id: string; size: string | null; color: string | null; stock: number }[]; stock: number }[] = [];
  let categories: string[] = [];
  let totalStock = 0;
  let outOfStockProducts = 0;
  let databaseError = "";
  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing.");
    const sql = neon(process.env.DATABASE_URL);
    const businessRows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' AND "isActive" = true LIMIT 1`;
    if (!businessRows.length) throw new Error("You & I Creation business record was not found.");
    const businessId = String(businessRows[0].id);
    const productRows = await sql`SELECT p."id", p."name", p."sku", p."description", p."priceKobo" AS price, p."stock", COALESCE((SELECT json_agg(i."url" ORDER BY i."sortOrder") FROM public."ProductImage" i WHERE i."productId" = p."id"), '[]'::json) AS images, COALESCE((SELECT json_agg(json_build_object('id', v."id", 'size', v."size", 'color', v."color", 'stock', v."stock") ORDER BY v."createdAt") FROM public."ProductVariant" v WHERE v."productId" = p."id" AND v."isActive" = true), '[]'::json) AS variants FROM public."Product" p WHERE p."businessId" = ${businessId} AND p."isActive" = true ORDER BY p."createdAt" DESC`;
    products = productRows.map((p: any) => ({ ...p, price: Number(p.price), stock: Number(p.stock), variants: Array.isArray(p.variants) ? p.variants.map((v: any) => ({ ...v, stock: Number(v.stock) })) : [], images: Array.isArray(p.images) ? p.images : [] }));
    const categoryRows = await sql`SELECT "name" FROM public."Category" WHERE "businessId" = ${businessId} ORDER BY "name"`;
    categories = categoryRows.map((c: any) => String(c.name));
    const inventoryRows = await sql`SELECT COALESCE(SUM("stock"),0)::text AS "totalStock", COUNT(*) FILTER (WHERE "stock" <= 0)::int AS "outOfStock" FROM public."Product" WHERE "businessId" = ${businessId} AND "isActive" = true`;
    totalStock = Number(inventoryRows[0]?.totalStock || 0);
    outOfStockProducts = Number(inventoryRows[0]?.outOfStock || 0);
  } catch (error) {
    console.error("Creation dashboard database read failed", error);
    databaseError = "The product database could not be loaded. Check the database connection and refresh.";
  }

  return (
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: "36px 18px 60px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
        <div><p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>PRIVATE ADMINISTRATION</p><h1 style={{ margin: 0, fontSize: 32 }}>You &amp; I Creation</h1><p style={{ color: "#666", marginBottom: 0 }}>Signed in as {email}</p></div>
        <SignOutButton />
      </header>
      <nav style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18 }}><a href="/dashboard/finance" style={{ background: "#171717", color: "#fff", padding: "12px 16px", borderRadius: 9, textDecoration: "none", fontWeight: 700 }}>Earnings & Expenses</a><a href="/dashboard/payment-settings" style={{ background: "#fff", color: "#171717", border: "1px solid #ddd", padding: "12px 16px", borderRadius: 9, textDecoration: "none", fontWeight: 700 }}>Payment Settings</a><a href="/dashboard/payment-verification" style={{ background: "#fff", color: "#171717", border: "1px solid #ddd", padding: "12px 16px", borderRadius: 9, textDecoration: "none", fontWeight: 700 }}>Verify Bank Transfers</a><a href="#inventory" style={{ background: "#fff", color: "#171717", border: "1px solid #ddd", padding: "12px 16px", borderRadius: 9, textDecoration: "none", fontWeight: 700 }}>Stock Inventory</a></nav>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginBottom: 22 }}>
        <div style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 }}><span style={{ color: "#777", fontSize: 13 }}>Products</span><strong style={{ display: "block", fontSize: 25, marginTop: 5 }}>{products.length}</strong></div>
        <div style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 }}><span style={{ color: "#777", fontSize: 13 }}>Categories</span><strong style={{ display: "block", fontSize: 25, marginTop: 5 }}>{categories.length}</strong></div>
        <div style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 }}><span style={{ color: "#777", fontSize: 13 }}>Total units in stock</span><strong style={{ display: "block", fontSize: 25, marginTop: 5 }}>{totalStock.toLocaleString("en-NG")}</strong></div>
        <div style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 }}><span style={{ color: "#777", fontSize: 13 }}>Out-of-stock products</span><strong style={{ display: "block", fontSize: 25, marginTop: 5 }}>{outOfStockProducts}</strong></div>
      </div>
      {databaseError ? <p role="alert" style={{ color: "#a32121", background: "#fff", padding: 16, borderRadius: 10 }}>{databaseError}</p> : <ProductManager products={products} categories={categories} />}
    </main>
  );
}
