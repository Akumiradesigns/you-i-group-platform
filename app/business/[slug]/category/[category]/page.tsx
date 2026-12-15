import type { Metadata } from "next";
import Link from "next/link";
import MainMenuLink from "@/components/main-menu-link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import CategoryListing, { type CategoryProduct } from "./listing";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; category: string }> }): Promise<Metadata> {
  const { slug, category: categorySlug } = await params;
  const business = await prisma.business.findUnique({ where: { slug, isActive: true }, select: { id: true, name: true } });
  if (!business) return {};
  const category = categorySlug === "all" ? { name: "All Products" } : await prisma.category.findFirst({ where: { businessId: business.id, slug: categorySlug }, select: { name: true } });
  if (!category) return {};
  const title = `${category.name} | ${business.name} | YOU & I GROUP OF COMPANIES`;
  const description = `Explore ${category.name.toLowerCase()} from ${business.name}. Discover products and collections available in Nigeria.`;
  const canonical = `${siteUrl}/business/${slug}/category/${categorySlug}`;
  return { title, description, keywords: [category.name, business.name, "Nigeria", "products"], alternates: { canonical }, openGraph: { title, description, url: canonical, siteName: "YOU & I GROUP OF COMPANIES", type: "website" } };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string; category: string }> }) {
  const { slug, category: categorySlug } = await params;
  const business = await prisma.business.findUnique({ where: { slug, isActive: true }, select: { id: true, name: true, slug: true } });
  if (!business) notFound();
  const isAllProducts = categorySlug === "all";
  const category = isAllProducts
    ? { id: "all", name: "All Products", slug: "all" }
    : await prisma.category.findFirst({ where: { businessId: business.id, slug: categorySlug }, select: { id: true, name: true, slug: true } });
  if (!category) notFound();

  const products = await prisma.product.findMany({
    where: { businessId: business.id, ...(isAllProducts ? {} : { categoryId: category.id }), isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" }, select: { url: true, altText: true } },
      variants: { where: { isActive: true }, orderBy: [{ size: "asc" }, { color: "asc" }], select: { id: true, sku: true, size: true, color: true, priceKobo: true, stock: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  const safeProducts: CategoryProduct[] = products.map((product) => ({
    id: product.id, sku: product.sku, name: product.name, description: product.description,
    priceKobo: product.priceKobo.toString(), stock: product.stock,
    images: product.images,
    variants: product.variants.map((variant) => ({ ...variant, priceKobo: variant.priceKobo.toString() }))
  }));

  const isSweepFeet = business.slug === "sweep-feet";
  const homeHref = `/business/${business.slug}`;
  const brand = isSweepFeet ? "SWEEP FEET CLEANING SERVICES" : "YOU & I CREATION";
  const collectionDescription = isSweepFeet
    ? "Explore professional cleaning chemicals, machines and equipment."
    : "Explore the collection and discover pieces selected for considered interiors.";

  return (
    <main className={`creation-category-page ${business.slug === "creation" ? "creation-products-vertical" : ""}`}>
      <header className={`creation-category-topbar ${isSweepFeet ? "sweep-category-topbar" : ""}`}>
        {isSweepFeet ? (
          <>
            <Link href={homeHref} className="creation-category-back">← BACK TO SWEEP FEET</Link>
            <MainMenuLink className="creation-category-home">Group Home</MainMenuLink>
          </>
        ) : (
          <>
            <Link href={homeHref} className="creation-category-brand">YOU & I <span>CREATION</span></Link>
            <div className="creation-category-top-actions"><MainMenuLink className="creation-category-home">⌂ Group Home</MainMenuLink><Link href={homeHref} className="creation-category-back">← You & I Creation Home</Link></div>
          </>
        )}
      </header>
      <section className="creation-category-intro">
        <p>{brand} · PRODUCT COLLECTION</p>
        <h1>{category.name}</h1>
        <span>{collectionDescription}</span>
      </section>
      <CategoryListing businessName={business.name} businessSlug={business.slug} products={safeProducts} categoryName={category.name} />
      <footer className="creation-category-footer"><Link href={homeHref}>← Back to {isSweepFeet ? "Sweep Feet Home" : "You & I Creation Home"}</Link><Link href={homeHref + "#business-products"}>Explore other collections →</Link></footer>
    </main>
  );
}
