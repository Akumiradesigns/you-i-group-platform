import Link from "next/link";
import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ business?: string; range?: string }>;

type BusinessReport = {
  id: string;
  slug: string;
  name: string;
  visitors: number;
  pageViews: number;
  whatsappClicks: number;
  enquiryClicks: number;
  productViews: number;
  addToCart: number;
  checkoutStarts: number;
  orders: number;
  completedOrders: number;
  enquiries: number;
  popularPages: Array<{ path: string; views: number }>;
  devices: Array<{ device: string; visits: number }>;
};

const ranges = [7, 30, 90];

export default async function AnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const result = await getBusinessAccess();
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 700, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }

  const params = await searchParams;
  const range = ranges.includes(Number(params.range)) ? Number(params.range) : 30;
  const selected = params.business
    ? result.access.businesses.find((business) => business.slug === params.business)
    : null;
  if (params.business && !selected) {
    return <main style={{ maxWidth: 700, margin: "10vh auto", padding: 24 }}><h1>Business access denied</h1><Link href="/dashboard/analytics">Return to analytics overview</Link></main>;
  }

  const businesses = selected ? [selected] : result.access.businesses;
  const since = new Date(Date.now() - range * 24 * 60 * 60 * 1000);
  const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
  let reports: BusinessReport[] = [];
  let error = "";

  if (!sql) {
    error = "The analytics database connection is not configured.";
  } else {
    try {
      reports = await Promise.all(businesses.map(async (business) => {
        const [eventRows, pageRows, deviceRows, orderRows, enquiryRows] = await Promise.all([
          sql`
            SELECT
              COUNT(DISTINCT "sessionId") FILTER (WHERE "eventName" = 'page_view')::int AS visitors,
              COUNT(*) FILTER (WHERE "eventName" = 'page_view')::int AS "pageViews",
              COUNT(*) FILTER (WHERE "eventName" = 'whatsapp_click')::int AS "whatsappClicks",
              COUNT(*) FILTER (WHERE "eventName" = 'enquiry_click')::int AS "enquiryClicks",
              COUNT(*) FILTER (WHERE "eventName" = 'product_view')::int AS "productViews",
              COUNT(*) FILTER (WHERE "eventName" = 'add_to_cart')::int AS "addToCart",
              COUNT(*) FILTER (WHERE "eventName" = 'checkout_started')::int AS "checkoutStarts"
            FROM public."WebsiteEvent"
            WHERE "businessId" = ${business.id} AND "createdAt" >= ${since}
          `,
          sql`
            SELECT "path", COUNT(*)::int AS views
            FROM public."WebsiteEvent"
            WHERE "businessId" = ${business.id}
              AND "eventName" = 'page_view' AND "createdAt" >= ${since}
            GROUP BY "path" ORDER BY views DESC LIMIT 5
          `,
          sql`
            SELECT COALESCE("deviceType", 'unknown') AS device, COUNT(*)::int AS visits
            FROM public."WebsiteEvent"
            WHERE "businessId" = ${business.id}
              AND "eventName" = 'page_view' AND "createdAt" >= ${since}
            GROUP BY "deviceType" ORDER BY visits DESC
          `,
          sql`
            SELECT COUNT(*)::int AS orders,
              COUNT(*) FILTER (WHERE "status" = 'DELIVERED')::int AS "completedOrders"
            FROM public."Order"
            WHERE "businessId" = ${business.id} AND "createdAt" >= ${since}
          `,
          sql`
            SELECT COUNT(*)::int AS enquiries
            FROM public."ServiceRequest"
            WHERE "businessId" = ${business.id} AND "createdAt" >= ${since}
          `,
        ]);

        const events = eventRows[0] || {};
        const orders = orderRows[0] || {};
        const enquiries = enquiryRows[0] || {};
        return {
          id: business.id,
          slug: business.slug,
          name: business.name,
          visitors: Number(events.visitors || 0),
          pageViews: Number(events.pageViews || 0),
          whatsappClicks: Number(events.whatsappClicks || 0),
          enquiryClicks: Number(events.enquiryClicks || 0),
          productViews: Number(events.productViews || 0),
          addToCart: Number(events.addToCart || 0),
          checkoutStarts: Number(events.checkoutStarts || 0),
          orders: Number(orders.orders || 0),
          completedOrders: Number(orders.completedOrders || 0),
          enquiries: Number(enquiries.enquiries || 0),
          popularPages: pageRows.map((row: Record<string, unknown>) => ({ path: String(row.path), views: Number(row.views) })),
          devices: deviceRows.map((row: Record<string, unknown>) => ({ device: String(row.device || "unknown"), visits: Number(row.visits) })),
        };
      }));
    } catch (cause) {
      console.error("Website analytics query failed", cause);
      error = 'Website analytics are not available yet. Apply the "20261215130000_website_analytics" database migration, then new visits will begin appearing here.';
    }
  }

  const totals = reports.reduce((sum, report) => ({
    visitors: sum.visitors + report.visitors,
    pageViews: sum.pageViews + report.pageViews,
    whatsappClicks: sum.whatsappClicks + report.whatsappClicks,
    enquiries: sum.enquiries + report.enquiries,
    orders: sum.orders + report.orders,
    completedOrders: sum.completedOrders + report.completedOrders,
  }), { visitors: 0, pageViews: 0, whatsappClicks: 0, enquiries: 0, orders: 0, completedOrders: 0 });

  const metric = (label: string, value: number) => (
          devices: deviceRows.map((row) => ({ device: String(row.device || "unknown"), visits: Number(row.visits) })),
        };
      }));
    } catch (cause) {
      console.error("Website analytics query failed", cause);
      error = 'Website analytics are not available yet. Apply the "20261215130000_website_analytics" database migration, then new visits will begin appearing here.';
    }
  }

  const totals = reports.reduce((sum, report) => ({
    visitors: sum.visitors + report.visitors,
    pageViews: sum.pageViews + report.pageViews,
    whatsappClicks: sum.whatsappClicks + report.whatsappClicks,
    enquiries: sum.enquiries + report.enquiries,
    orders: sum.orders + report.orders,
    completedOrders: sum.completedOrders + report.completedOrders,
  }), { visitors: 0, pageViews: 0, whatsappClicks: 0, enquiries: 0, orders: 0, completedOrders: 0 });

  const metric = (label: string, value: number) => (
    <div key={label} style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 }}>
      <span style={{ color: "#777", fontSize: 13 }}>{label}</span>
      <strong style={{ display: "block", fontSize: 26, marginTop: 6 }}>{value.toLocaleString()}</strong>
    </div>
  );

  return (
    <main style={{ maxWidth: 1180, margin: "0 auto", padding: "30px 18px 64px" }}>
      <p style={{ margin: "0 0 16px" }}><Link href={selected ? `/dashboard?business=${selected.slug}` : "/dashboard"} style={{ color: "#555" }}>← Back to dashboard</Link></p>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, marginBottom: 24 }}>
        <div>
          <p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>WEBSITE PERFORMANCE</p>
          <h1 style={{ margin: 0, fontSize: 28 }}>Analytics &amp; Google visibility</h1>
          <p style={{ color: "#666", marginBottom: 0 }}>Business-scoped website activity · Last {range} days</p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {ranges.map((days) => <Link key={days} href={`/dashboard/analytics?${selected ? `business=${selected.slug}&` : ""}range=${days}`} style={{ padding: "9px 12px", border: "1px solid #ccc", borderRadius: 8, color: days === range ? "#fff" : "#171717", textDecoration: "none", background: days === range ? "#171717" : "#fff", fontSize: 13 }}>{days} days</Link>)}
        </div>
      </header>

      {error && <p role="alert" style={{ color: "#8d251e", background: "#fff4f2", border: "1px solid #f0c9c4", padding: 14, borderRadius: 10 }}>{error}</p>}

      {!selected && result.access.isGroupAdmin && (
        <section style={{ marginBottom: 22, display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href={`/dashboard/analytics?range=${range}`} style={{ color: "#171717", border: "1px solid #bbb", borderRadius: 8, padding: "8px 12px", textDecoration: "none", fontSize: 13 }}>All businesses</Link>
          {result.access.businesses.map((business) => <Link key={business.id} href={`/dashboard/analytics?business=${business.slug}&range=${range}`} style={{ color: "#171717", border: "1px solid #bbb", borderRadius: 8, padding: "8px 12px", textDecoration: "none", fontSize: 13 }}>{business.name}</Link>)}
        </section>
      )}

      {!selected && (
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 12, marginBottom: 26 }}>
          {metric("Visitors", totals.visitors)}
          {metric("Page views", totals.pageViews)}
          {metric("WhatsApp clicks", totals.whatsappClicks)}
          {metric("Enquiries", totals.enquiries)}
          {metric("Orders", totals.orders)}
          {metric("Completed orders", totals.completedOrders)}
        </section>
      )}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))", gap: 14 }}>
        {reports.map((report) => (
          <article key={report.id} style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 14, padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", marginBottom: 16 }}>
              <div><p style={{ color: "#777", fontSize: 11, letterSpacing: 1.2, margin: "0 0 6px" }}>BUSINESS REPORT</p><h2 style={{ fontSize: 17, margin: 0 }}>{report.name}</h2></div>
              {result.access.isGroupAdmin && <Link href={`/dashboard/analytics?business=${report.slug}&range=${range}`} style={{ color: "#555", fontSize: 12 }}>Details →</Link>}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 9, marginBottom: 16 }}>
              {metric("Visitors", report.visitors)}
              {metric("Page views", report.pageViews)}
              {metric("WhatsApp clicks", report.whatsappClicks)}
              {metric("Enquiries", report.enquiries)}
              {metric("Product views", report.productViews)}
              {metric("Add to cart", report.addToCart)}
              {metric("Checkout starts", report.checkoutStarts)}
              {metric("Orders", report.orders)}
            </div>
            <h3 style={{ fontSize: 13, margin: "12px 0 8px" }}>Popular pages</h3>
            {report.popularPages.length ? report.popularPages.map((page) => <div key={page.path} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderTop: "1px solid #eee", padding: "7px 0", fontSize: 12 }}><span style={{ overflowWrap: "anywhere" }}>{page.path}</span><strong>{page.views}</strong></div>) : <p style={{ color: "#777", fontSize: 12 }}>No page-view data yet.</p>}
            <h3 style={{ fontSize: 13, margin: "14px 0 8px" }}>Devices</h3>
            {report.devices.length ? report.devices.map((device) => <div key={device.device} style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #eee", padding: "7px 0", fontSize: 12 }}><span>{device.device}</span><strong>{device.visits}</strong></div>) : <p style={{ color: "#777", fontSize: 12 }}>No device data yet.</p>}
          </article>
        ))}
      </section>

      <section style={{ marginTop: 26, background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18 }}>
        <h2 style={{ fontSize: 17, margin: "0 0 8px" }}>Google Search visibility</h2>
        <p style={{ color: "#666", fontSize: 13, lineHeight: 1.6, margin: 0 }}>Business landing pages now publish distinct page titles, descriptions, canonical URLs and social sharing metadata. A public sitemap and robots policy are also in place. Google Search Console verification and submission still require the verified website property and its owner verification token.</p>
        <p style={{ color: "#777", fontSize: 12, margin: "10px 0 0" }}>Analytics counts start after the tracking migration is applied and the development build is deployed. Historical visits are not reconstructed.</p>
      </section>
    </main>
  );
}
