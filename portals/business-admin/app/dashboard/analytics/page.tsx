import Link from "next/link";
import { redirect } from "next/navigation";
import { neon } from "@/lib/db/neon-compat";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

const ranges = [7, 30, 90] as const;
type Report = {
  id: string; slug: string; name: string;
  visitors: number; pageViews: number; whatsapp: number; enquiriesClicked: number; supportEngagement: number;
  productViews: number; cartAdds: number; checkoutStarts: number;
  orders: number; completedOrders: number; serviceRequests: number;
  pages: Array<{ path: string; views: number }>;
  sources: Array<{ source: string; visits: number }>;
  popularProducts: Array<{ name: string; views: number }>;
  popularServices: Array<{ name: string; enquiries: number }>;
  devices: Array<{ device: string; count: number }>;
};

const number = (value: unknown) => Number(value || 0);
const cardStyle = { background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 };
const linkStyle = { display: "inline-block", padding: "9px 12px", border: "1px solid #ccc", borderRadius: 8, color: "#171717", textDecoration: "none", fontSize: 13 } as const;

export default async function AnalyticsPage({ searchParams }: {
  searchParams: Promise<{ business?: string; range?: string }>;
}) {
  const accessResult = await getBusinessAccess();
  if (!accessResult.ok) {
    if (accessResult.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 700, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{accessResult.error}</p></main>;
  }

  const { access } = accessResult;
  const params = await searchParams;
  const range = ranges.includes(Number(params.range) as 7 | 30 | 90) ? Number(params.range) : 30;
  const selected = params.business ? access.businesses.find((item) => item.slug === params.business) : null;
  if (params.business && !selected) {
    return <main style={{ maxWidth: 700, margin: "10vh auto", padding: 24 }}><h1>Business access denied</h1><Link href="/dashboard/analytics">Return to analytics overview</Link></main>;
  }

  const businesses = selected ? [selected] : access.businesses;
  const since = new Date(Date.now() - range * 24 * 60 * 60 * 1000);
  let reports: Report[] = [];
  let error = "";
  if (!process.env.DATABASE_URL) {
    error = "The existing database connection is not configured for this portal.";
  } else {
    try {
      const sql = neon(process.env.DATABASE_URL);
      reports = await Promise.all(businesses.map(async (business) => {
        const [events, pages, devices, sources, popularProducts, popularServices, orders, enquiries] = await Promise.all([
          sql`SELECT
            COUNT(DISTINCT "sessionId") FILTER (WHERE "eventName" = 'page_view')::int AS visitors,
            COUNT(*) FILTER (WHERE "eventName" = 'page_view')::int AS "pageViews",
            COUNT(*) FILTER (WHERE "eventName" = 'whatsapp_click')::int AS whatsapp,
            COUNT(*) FILTER (WHERE "eventName" = 'enquiry_click')::int AS "enquiriesClicked",
            COUNT(*) FILTER (WHERE "eventName" = 'support_engagement')::int AS "supportEngagement",
            COUNT(*) FILTER (WHERE "eventName" = 'product_view')::int AS "productViews",
            COUNT(*) FILTER (WHERE "eventName" = 'add_to_cart')::int AS "cartAdds",
            COUNT(*) FILTER (WHERE "eventName" = 'checkout_started')::int AS "checkoutStarts"
            FROM public."WebsiteEvent" WHERE "businessId" = ${business.id} AND "createdAt" >= ${since}`,
          sql`SELECT "path", COUNT(*)::int AS views FROM public."WebsiteEvent"
            WHERE "businessId" = ${business.id} AND "eventName" = 'page_view' AND "createdAt" >= ${since}
            GROUP BY "path" ORDER BY views DESC LIMIT 6`,
          sql`SELECT COALESCE("deviceType", 'unknown') AS device, COUNT(*)::int AS count
            FROM public."WebsiteEvent" WHERE "businessId" = ${business.id}
            AND "eventName" = 'page_view' AND "createdAt" >= ${since}
            GROUP BY "deviceType" ORDER BY count DESC`,
          sql`SELECT COALESCE(NULLIF(split_part("referrer", '/', 3), ''), 'Direct / unknown') AS source,
            COUNT(*)::int AS visits FROM public."WebsiteEvent"
            WHERE "businessId" = ${business.id} AND "eventName" = 'page_view'
            AND "createdAt" >= ${since}
            GROUP BY source ORDER BY visits DESC LIMIT 8`,
          sql`SELECT COALESCE(p."name", e."metadata"->>'productName', e."path") AS name, COUNT(*)::int AS views
            FROM public."WebsiteEvent" e
            LEFT JOIN public."Product" p ON p."id" = e."metadata"->>'productId' AND p."businessId" = e."businessId"
            WHERE e."businessId" = ${business.id} AND e."eventName" = 'product_view'
            AND e."createdAt" >= ${since}
            GROUP BY p."name", e."metadata"->>'productName', e."path" ORDER BY views DESC LIMIT 6`,
          sql`SELECT "serviceName" AS name, COUNT(*)::int AS enquiries
            FROM public."ServiceRequest" WHERE "businessId" = ${business.id}
            AND "createdAt" >= ${since} GROUP BY "serviceName" ORDER BY enquiries DESC LIMIT 6`,
          sql`SELECT COUNT(*)::int AS orders,
            COUNT(*) FILTER (WHERE "status" = 'DELIVERED')::int AS "completedOrders"
            FROM public."Order" WHERE "businessId" = ${business.id} AND "createdAt" >= ${since}`,
          sql`SELECT COUNT(*)::int AS total FROM public."ServiceRequest"
            WHERE "businessId" = ${business.id} AND "createdAt" >= ${since}`
        ]);
        const e = events[0] || {};
        const o = orders[0] || {};
        return {
          id: business.id, slug: business.slug, name: business.name,
          visitors: number(e.visitors), pageViews: number(e.pageViews), whatsapp: number(e.whatsapp),
          enquiriesClicked: number(e.enquiriesClicked), supportEngagement: number(e.supportEngagement), productViews: number(e.productViews),
          cartAdds: number(e.cartAdds), checkoutStarts: number(e.checkoutStarts),
          orders: number(o.orders), completedOrders: number(o.completedOrders),
          serviceRequests: number(enquiries[0]?.total),
          pages: pages.map((item: Record<string, unknown>) => ({ path: String(item.path), views: number(item.views) })),
          sources: sources.map((item: Record<string, unknown>) => ({ source: String(item.source), visits: number(item.visits) })),
          popularProducts: popularProducts.map((item: Record<string, unknown>) => ({ name: String(item.name), views: number(item.views) })),
          popularServices: popularServices.map((item: Record<string, unknown>) => ({ name: String(item.name), enquiries: number(item.enquiries) })),
          devices: devices.map((item: Record<string, unknown>) => ({ device: String(item.device), count: number(item.count) }))
        };
      }));
    } catch (cause) {
      console.error("Website analytics report failed", cause);
      error = "Analytics data is not available yet. The tracking migration must be applied to the preview database before visits can appear.";
    }
  }

  const totals = reports.reduce((sum, r) => ({
    visitors: sum.visitors + r.visitors, pageViews: sum.pageViews + r.pageViews,
    whatsapp: sum.whatsapp + r.whatsapp, enquiriesClicked: sum.enquiriesClicked + r.enquiriesClicked,
    productViews: sum.productViews + r.productViews, cartAdds: sum.cartAdds + r.cartAdds,
    checkoutStarts: sum.checkoutStarts + r.checkoutStarts, orders: sum.orders + r.orders,
    completedOrders: sum.completedOrders + r.completedOrders,
    supportEngagement: sum.supportEngagement + r.supportEngagement,
    serviceRequests: sum.serviceRequests + r.serviceRequests
  }), { visitors: 0, pageViews: 0, whatsapp: 0, enquiriesClicked: 0, productViews: 0, cartAdds: 0,
    checkoutStarts: 0, orders: 0, completedOrders: 0, supportEngagement: 0, serviceRequests: 0 });

  const metric = (label: string, value: number) => <div key={label} style={cardStyle}>
    <span style={{ color: "#777", fontSize: 13 }}>{label}</span>
    <strong style={{ display: "block", fontSize: 25, marginTop: 6 }}>{value.toLocaleString()}</strong>
  </div>;

  return <main style={{ maxWidth: 1180, margin: "0 auto", padding: "30px 18px 64px" }}>
    <p style={{ margin: "0 0 16px" }}><Link href={selected ? `/dashboard?business=${selected.slug}` : "/dashboard"} style={{ color: "#555" }}>← Back to dashboard</Link></p>
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
      <div>
        <p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>WEBSITE PERFORMANCE</p>
        <h1 style={{ margin: 0, fontSize: 28 }}>Website analytics</h1>
        <p style={{ color: "#666", marginBottom: 0 }}>{selected ? selected.name : access.isGroupAdmin ? "Group-wide view · all authorised businesses" : "Your assigned business"} · Last {range} days</p>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {ranges.map((days) => <Link key={days} href={`/dashboard/analytics?${selected ? `business=${selected.slug}&` : ""}range=${days}`} style={{ ...linkStyle, background: days === range ? "#171717" : "#fff", color: days === range ? "#fff" : "#171717" }}>{days} days</Link>)}
      </div>
    </header>

    {error && <p role="alert" style={{ color: "#8d251e", background: "#fff4f2", border: "1px solid #f0c9c4", padding: 14, borderRadius: 10 }}>{error}</p>}

    {!selected && access.isGroupAdmin && <nav style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 22 }}>
      <Link href={`/dashboard/analytics?range=${range}`} style={linkStyle}>All businesses</Link>
      {access.businesses.map((business) => <Link key={business.id} href={`/dashboard/analytics?business=${business.slug}&range=${range}`} style={linkStyle}>{business.name}</Link>)}
    </nav>}

    {!selected && <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 12, marginBottom: 24 }}>
      {metric("Visitors", totals.visitors)}
      {metric("Page views", totals.pageViews)}
      {metric("WhatsApp clicks", totals.whatsapp)}
      {metric("Enquiry clicks", totals.enquiriesClicked)}
      {metric("Product views", totals.productViews)}
      {metric("Add to cart", totals.cartAdds)}
      {metric("Checkout starts", totals.checkoutStarts)}
      {metric("Orders", totals.orders)}
      {metric("Completed orders", totals.completedOrders)}
      {metric("Service requests", totals.serviceRequests)}
      {metric("Support engagement", totals.supportEngagement)}
    </section>}

    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))", gap: 14 }}>
      {reports.map((r) => <article key={r.id} style={{ ...cardStyle, padding: 19 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ fontSize: 18, margin: 0 }}>{r.name}</h2>
          {access.isGroupAdmin && !selected && <Link href={`/dashboard/analytics?business=${r.slug}&range=${range}`} style={{ color: "#555", fontSize: 12 }}>Details →</Link>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 9 }}>
          {metric("Visitors", r.visitors)}{metric("Page views", r.pageViews)}
          {metric("WhatsApp clicks", r.whatsapp)}{metric("Enquiry clicks", r.enquiriesClicked)}
          {metric("Product views", r.productViews)}{metric("Add to cart", r.cartAdds)}
          {metric("Checkout starts", r.checkoutStarts)}{metric("Orders", r.orders)}
          {metric("Completed orders", r.completedOrders)}{metric("Service requests", r.serviceRequests)}
          {metric("Support engagement", r.supportEngagement)}
        </div>
        <h3 style={{ fontSize: 14, margin: "18px 0 8px" }}>Popular products</h3>
        {r.popularProducts.length ? r.popularProducts.map((p) => <div key={p.name} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderTop: "1px solid #eee", padding: "8px 0", fontSize: 12 }}><span>{p.name}</span><strong>{p.views}</strong></div>) : <p style={{ color: "#777", fontSize: 12 }}>No product views recorded in this period.</p>}
        <h3 style={{ fontSize: 14, margin: "16px 0 8px" }}>Popular services</h3>
        {r.popularServices.length ? r.popularServices.map((s) => <div key={s.name} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderTop: "1px solid #eee", padding: "8px 0", fontSize: 12 }}><span>{s.name}</span><strong>{s.enquiries}</strong></div>) : <p style={{ color: "#777", fontSize: 12 }}>No service enquiries recorded in this period.</p>}
        <h3 style={{ fontSize: 14, margin: "18px 0 8px" }}>Popular pages</h3>
        {r.pages.length ? r.pages.map((p) => <div key={p.path} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderTop: "1px solid #eee", padding: "8px 0", fontSize: 12 }}><span style={{ overflowWrap: "anywhere" }}>{p.path}</span><strong>{p.views}</strong></div>) : <p style={{ color: "#777", fontSize: 12 }}>No page views recorded in this period.</p>}
        <h3 style={{ fontSize: 14, margin: "16px 0 8px" }}>Traffic sources</h3>
        {r.sources.length ? r.sources.map((s) => <div key={s.source} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #eee", padding: "8px 0", fontSize: 12 }}><span style={{ overflowWrap: "anywhere" }}>{s.source}</span><strong>{s.visits}</strong></div>) : <p style={{ color: "#777", fontSize: 12 }}>No referral data recorded in this period.</p>}
        <h3 style={{ fontSize: 14, margin: "16px 0 8px" }}>Devices</h3>
        {r.devices.length ? r.devices.map((d) => <div key={d.device} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #eee", padding: "8px 0", fontSize: 12 }}><span>{d.device}</span><strong>{d.count}</strong></div>) : <p style={{ color: "#777", fontSize: 12 }}>No device data recorded in this period.</p>}
      </article>)}
    </section>

    <section style={{ ...cardStyle, marginTop: 24 }}>
      <h2 style={{ fontSize: 17, margin: "0 0 8px" }}>Search engine visibility</h2>
      <p style={{ color: "#666", fontSize: 13, lineHeight: 1.6, margin: 0 }}>The website clone now includes business-specific page metadata, canonical URL support, a sitemap and crawler rules. Google Search Console ownership verification and sitemap submission are separate steps and are not yet connected.</p>
      <p style={{ color: "#777", fontSize: 12, margin: "10px 0 0" }}>Tracking begins after the clone is deployed and its preview database receives the analytics migration. Historical visits are not recreated.</p>
    </section>
  </main>;
}
