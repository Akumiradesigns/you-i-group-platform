import Link from "next/link";
import { redirect } from "next/navigation";
import { neon } from "@/lib/db/neon-compat";
import SignOutButton from "./sign-out-button";
import { getBusinessAccess } from "@/lib/auth/business-access";
import AutosManagementWorkspace from "./autos-management-workspace";

export const dynamic = "force-dynamic";

type WebStats = {
  visitors: number;
  pageViews: number;
  whatsappClicks: number;
  enquiryClicks: number;
  productViews: number;
  cartAdds: number;
  checkoutStarts: number;
  popularPages: Array<{ path: string; views: number }>;
  devices: Array<{ device: string; visits: number }>;
};

const emptyWebStats: WebStats = {
  visitors: 0, pageViews: 0, whatsappClicks: 0, enquiryClicks: 0,
  productViews: 0, cartAdds: 0, checkoutStarts: 0, popularPages: [], devices: [],
};

async function loadWebStats(sql: any, businessId: string): Promise<WebStats> {
  const [summaryRows, pageRows, deviceRows] = await Promise.all([
    sql`
      SELECT
        COUNT(*) FILTER (WHERE "eventName" = 'page_view')::int AS "pageViews",
        COUNT(DISTINCT "sessionId") FILTER (WHERE "eventName" = 'page_view')::int AS visitors,
        COUNT(*) FILTER (WHERE "eventName" = 'whatsapp_click')::int AS "whatsappClicks",
        COUNT(*) FILTER (WHERE "eventName" = 'enquiry_click')::int AS "enquiryClicks",
        COUNT(*) FILTER (WHERE "eventName" = 'product_view')::int AS "productViews",
        COUNT(*) FILTER (WHERE "eventName" = 'add_to_cart')::int AS "cartAdds",
        COUNT(*) FILTER (WHERE "eventName" = 'checkout_started')::int AS "checkoutStarts"
      FROM public."WebsiteEvent"
      WHERE "businessId" = ${businessId}
        AND "createdAt" >= NOW() - INTERVAL '30 days'
    `,
    sql`
      SELECT "path", COUNT(*)::int AS views
      FROM public."WebsiteEvent"
      WHERE "businessId" = ${businessId}
        AND "eventName" = 'page_view'
        AND "createdAt" >= NOW() - INTERVAL '30 days'
      GROUP BY "path"
      ORDER BY views DESC
      LIMIT 5
    `,
    sql`
      SELECT COALESCE("deviceType", 'unknown') AS device, COUNT(*)::int AS visits
      FROM public."WebsiteEvent"
      WHERE "businessId" = ${businessId}
        AND "eventName" = 'page_view'
        AND "createdAt" >= NOW() - INTERVAL '30 days'
      GROUP BY "deviceType"
      ORDER BY visits DESC
    `,
  ]);
  const row = summaryRows[0] || {};
  return {
    visitors: Number(row.visitors || 0),
    pageViews: Number(row.pageViews || 0),
    whatsappClicks: Number(row.whatsappClicks || 0),
    enquiryClicks: Number(row.enquiryClicks || 0),
    productViews: Number(row.productViews || 0),
    cartAdds: Number(row.cartAdds || 0),
    checkoutStarts: Number(row.checkoutStarts || 0),
    popularPages: pageRows.map((item: any) => ({ path: String(item.path), views: Number(item.views || 0) })),
    devices: deviceRows.map((item: any) => ({ device: String(item.device), visits: Number(item.visits || 0) })),
  };
}

async function loadGroupWebStats(sql: any, businessIds: string[]): Promise<WebStats> {
  const rows = await sql`
    SELECT
      COUNT(*) FILTER (WHERE "eventName" = 'page_view')::int AS "pageViews",
      COUNT(DISTINCT "sessionId") FILTER (WHERE "eventName" = 'page_view')::int AS visitors,
      COUNT(*) FILTER (WHERE "eventName" = 'whatsapp_click')::int AS "whatsappClicks",
      COUNT(*) FILTER (WHERE "eventName" = 'enquiry_click')::int AS "enquiryClicks",
      COUNT(*) FILTER (WHERE "eventName" = 'product_view')::int AS "productViews",
      COUNT(*) FILTER (WHERE "eventName" = 'add_to_cart')::int AS "cartAdds",
      COUNT(*) FILTER (WHERE "eventName" = 'checkout_started')::int AS "checkoutStarts"
    FROM public."WebsiteEvent"
    WHERE "businessId" = ANY(${sql.array(businessIds)})
      AND "createdAt" >= NOW() - INTERVAL '30 days'
  `;
  const row = rows[0] || {};
  return {
    visitors: Number(row.visitors || 0),
    pageViews: Number(row.pageViews || 0),
    whatsappClicks: Number(row.whatsappClicks || 0),
    enquiryClicks: Number(row.enquiryClicks || 0),
    productViews: Number(row.productViews || 0),
    cartAdds: Number(row.cartAdds || 0),
    checkoutStarts: Number(row.checkoutStarts || 0),
    popularPages: [],
    devices: [],
  };
}

type Stats = {
  enquiries: number;
  orders: number;
  customers: number;
  conversations: number;
  products: number;
  vehicles: number;
  talents: number;
  bookings: number;
  contracts: number;
  payments: number;
  projectUpdates: number;
};
const emptyStats: Stats = {
  enquiries: 0, orders: 0, customers: 0, conversations: 0, products: 0,
  vehicles: 0, talents: 0, bookings: 0, contracts: 0, payments: 0, projectUpdates: 0,
};
const descriptors: Record<string, string> = {
  creation: "Interior Design · Decoration · Renovation · Interior Products",
  management: "Talent · PR · Marketing · Branding · Digital Media",
  "sweep-feet": "Residential · Commercial · Deep Cleaning · Chair Washing · Fumigation",
  autos: "Vehicle Sourcing · Vehicle Sales · Vehicle Supply",
  structural: "Civil Engineering · Construction · Project Delivery",
};
const labels: Record<string, string> = {
  creation: "YOU & I CREATION",
  management: "YOU & I MANAGEMENT",
  "sweep-feet": "SWEEP FEET CLEANING SERVICES",
  autos: "YOU & I AUTOS",
  structural: "STRUCTURAL",
};

async function loadStats(sql: any, businessId: string): Promise<Stats> {
  const rows = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM public."ServiceRequest" WHERE "businessId" = ${businessId}) AS enquiries,
      (SELECT COUNT(*)::int FROM public."Order" WHERE "businessId" = ${businessId}) AS orders,
      (SELECT COUNT(DISTINCT c."id")::int FROM public."Customer" c
        WHERE EXISTS (SELECT 1 FROM public."Order" o WHERE o."customerId"=c."id" AND o."businessId"=${businessId})
           OR EXISTS (SELECT 1 FROM public."ServiceRequest" s WHERE s."customerId"=c."id" AND s."businessId"=${businessId})) AS customers,
      (SELECT COUNT(*)::int FROM public."Conversation" WHERE "businessId" = ${businessId}) AS conversations,
      (SELECT COUNT(*)::int FROM public."Product" WHERE "businessId" = ${businessId} AND "isActive" = true) AS products,
      (SELECT COUNT(*)::int FROM public."Vehicle" WHERE "businessId" = ${businessId} AND "isActive" = true) AS vehicles,
      (SELECT COUNT(*)::int FROM public."ManagementTalent" WHERE "businessId" = ${businessId}) AS talents,
      (SELECT COUNT(*)::int FROM public."ManagementBooking" WHERE "businessId" = ${businessId}) AS bookings,
      (SELECT COUNT(*)::int FROM public."ManagementContract" WHERE "businessId" = ${businessId}) AS contracts,
      (SELECT COUNT(*)::int FROM public."ManagementPayment" WHERE "businessId" = ${businessId}) AS payments,
      (SELECT COUNT(*)::int FROM public."ProjectUpdate" pu
        JOIN public."ServiceRequest" sr ON sr."id"=pu."serviceRequestId"
        WHERE sr."businessId" = ${businessId}) AS "projectUpdates"
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) return emptyStats;
  return {
    enquiries: Number(row.enquiries || 0), orders: Number(row.orders || 0),
    customers: Number(row.customers || 0), conversations: Number(row.conversations || 0),
    products: Number(row.products || 0), vehicles: Number(row.vehicles || 0),
    talents: Number(row.talents || 0), bookings: Number(row.bookings || 0),
    contracts: Number(row.contracts || 0), payments: Number(row.payments || 0),
    projectUpdates: Number(row.projectUpdates || 0),
  };
}

function metricItems(stats: Stats, businessSlug: string) {
  const shared = [
    ["Clients / Customers", stats.customers],
    ["Enquiries / Projects", stats.enquiries],
    ["Conversations", stats.conversations],
  ] as const;

  const businessMetrics: Record<string, readonly (readonly [string, number])[]> = {
    creation: [
      ["Orders", stats.orders],
      ["Products", stats.products],
      ["Payment records", stats.payments],
      ["Project updates", stats.projectUpdates],
    ],
    management: [
      ["Talent profiles", stats.talents],
      ["Bookings / Campaigns", stats.bookings],
      ["Contracts", stats.contracts],
      ["Payment records", stats.payments],
    ],
    "sweep-feet": [
      ["Orders", stats.orders],
      ["Products", stats.products],
      ["Payment records", stats.payments],
      ["Project updates", stats.projectUpdates],
    ],
    autos: [
      ["Vehicle inventory", stats.vehicles],
      ["Orders / Sales", stats.orders],
      ["Payment records", stats.payments],
    ],
    structural: [
      ["Project updates", stats.projectUpdates],
      ["Contracts", stats.contracts],
      ["Payment records", stats.payments],
    ],
  };

  return [...shared, ...(businessMetrics[businessSlug] || [])];
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ business?: string }>;
}) {
  const accessResult = await getBusinessAccess();
  if (!accessResult.ok) {
    if (accessResult.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{accessResult.error}</p></main>;
  }
  const { access } = accessResult;
  if (!access.businesses.length) {
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>No business workspace assigned</h1><p>Your account is signed in, but no active business access has been assigned. Ask the Group Administrator to grant access.</p><SignOutButton /></main>;
  }

  const params = await searchParams;
  const requestedSlug = (params.business || "").trim();
  const selected = requestedSlug
    ? access.businesses.find((item) => item.slug === requestedSlug)
    : null;
  if (requestedSlug && !selected) {
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Business access denied</h1><p>This account is not authorised to open that business workspace.</p><p><Link href="/dashboard">Return to your group overview</Link></p></main>;
  }

  let statsById = new Map<string, Stats>();
  let webStatsById = new Map<string, WebStats>();
  let databaseError = "";
  try {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing.");
    const sql = neon(process.env.DATABASE_URL);
    // Load only the selected workspace when one is open. The group overview
    // needs totals across all businesses, but its web totals can be aggregated
    // in one query rather than three queries per business.
    const businessesToLoad = selected ? [selected] : access.businesses;
    const businessIds = businessesToLoad.map((business) => business.id);
    const [statsResults, overviewWebStats] = await Promise.all([
      Promise.all(businessesToLoad.map(async (business) => ({
        id: business.id,
        stats: await loadStats(sql, business.id),
      }))),
      selected
        ? loadWebStats(sql, selected.id)
        : loadGroupWebStats(sql, businessIds),
    ]);
    statsById = new Map(statsResults.map((item) => [item.id, item.stats]));
    webStatsById = new Map([[selected?.id || "__group__", overviewWebStats]]);
  } catch (error) {
    console.error("Unified admin overview query failed", error);
    databaseError = "Business activity could not be loaded. The workspace list is available, but confirm the database connection and existing business tables.";
  }

  const activeStats = selected ? (statsById.get(selected.id) || emptyStats) : null;
  const activeWebStats = selected ? (webStatsById.get(selected.id) || emptyWebStats) : null;
  const webTotals = [...webStatsById.values()].reduce((total, current) => ({
    visitors: total.visitors + current.visitors,
    pageViews: total.pageViews + current.pageViews,
    whatsappClicks: total.whatsappClicks + current.whatsappClicks,
    enquiryClicks: total.enquiryClicks + current.enquiryClicks,
    productViews: total.productViews + current.productViews,
    cartAdds: total.cartAdds + current.cartAdds,
    checkoutStarts: total.checkoutStarts + current.checkoutStarts,
  }), { visitors: 0, pageViews: 0, whatsappClicks: 0, enquiryClicks: 0, productViews: 0, cartAdds: 0, checkoutStarts: 0 });
  const totals = [...statsById.values()].reduce((total, current) => {
    for (const key of Object.keys(emptyStats) as (keyof Stats)[]) total[key] += current[key];
    return total;
  }, { ...emptyStats });

  return (
    <main style={{ maxWidth: 1180, margin: "0 auto", padding: "30px 18px 64px" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 30 }}>
        <div>
          <p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700, marginBottom: 8 }}>PRIVATE GROUP ADMINISTRATION</p>
          <h1 style={{ margin: 0, fontSize: 30 }}>YOU &amp; I GROUP</h1>
          <p style={{ color: "#666", marginBottom: 0 }}>One administration portal · {access.isGroupAdmin ? "Group Administrator" : "Assigned business access"} · {access.email}</p>
        </div>
        <SignOutButton />
      </header>

      {databaseError && <p role="alert" style={{ color: "#8d251e", background: "#fff4f2", border: "1px solid #f0c9c4", padding: 14, borderRadius: 10 }}>{databaseError}</p>}

      {!selected ? (
        <>
          <section style={{ marginBottom: 30, background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18 }}>
            <h2 style={{ fontSize: 20, margin: "0 0 6px" }}>Website analytics · Last 30 days</h2>
            <p style={{ color: "#777", fontSize: 12, margin: "0 0 14px" }}>Combined activity across the business workspaces available to this Group Owner account.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10 }}>
              {[
                ["Visitors", webTotals.visitors], ["Page views", webTotals.pageViews],
                ["WhatsApp clicks", webTotals.whatsappClicks], ["Enquiry clicks", webTotals.enquiryClicks],
                ["Product views", webTotals.productViews], ["Cart additions", webTotals.cartAdds],
                ["Checkout starts", webTotals.checkoutStarts],
              ].map(([label, value]) => <div key={label} style={{ background: "#f8f8f6", borderRadius: 9, padding: 13 }}>
                <span style={{ color: "#777", fontSize: 12 }}>{label}</span><strong style={{ display: "block", fontSize: 23, marginTop: 5 }}>{value}</strong>
              </div>)}
            </div>
            <Link href="/dashboard/analytics" style={{ display: "inline-block", marginTop: 14, background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open website analytics</Link>
          </section>
          <section style={{ marginBottom: 30 }}>
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>Group overview</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 12 }}>
              {[
                ["Businesses you can access", access.businesses.length],
                ["Customers", totals.customers],
                ["Enquiries / Projects", totals.enquiries],
                ["Orders", totals.orders],
                ["Products", totals.products],
                ["Vehicles", totals.vehicles],
              ].map(([label, value]) => <div key={label} style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 }}>
                <span style={{ color: "#777", fontSize: 13 }}>{label}</span><strong style={{ display: "block", fontSize: 26, marginTop: 6 }}>{value}</strong>
              </div>)}
            </div>
          </section>
          <section style={{ marginBottom: 24, background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 7px" }}>Customer support</h2>
            <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5, margin: "0 0 13px" }}>Open customer conversations, reply to messages and manage support status for your authorised businesses.</p>
            <Link href="/dashboard/support" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open support inbox</Link>
          </section>
          <section style={{ marginBottom: 24, background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 7px" }}>Customer orders</h2>
            <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5, margin: "0 0 13px" }}>Review customer orders and update their progress across the businesses you can access.</p>
            <Link href="/dashboard/orders" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Manage customer orders</Link>
          </section>
          {access.isGroupAdmin && <section style={{ marginBottom: 24, background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18 }}>
            <h2 style={{ fontSize: 18, margin: "0 0 7px" }}>Customer notification settings</h2>
            <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5, margin: "0 0 13px" }}>Set a separate WhatsApp recipient for each business. This saves the numbers only; WhatsApp sending is not connected.</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/dashboard/access" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Set up business logins</Link>
              <Link href="/dashboard/notifications" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Manage business WhatsApp numbers</Link>
              <Link href="/dashboard/notifications/outbox" style={{ display: "inline-block", background: "#fff", color: "#171717", border: "1px solid #ccc", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>View notification queue</Link>
            </div>
          </section>}
          <section>
            <h2 style={{ fontSize: 20, marginBottom: 14 }}>Your business workspaces</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(245px,1fr))", gap: 14 }}>
              {access.businesses.map((business) => {
                const stats = statsById.get(business.id) || emptyStats;
                return <article key={business.id} style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 14, padding: 19 }}>
                  <p style={{ color: "#777", fontSize: 11, fontWeight: 700, letterSpacing: 1.3, margin: "0 0 8px" }}>{business.role.replace("_", " ")}</p>
                  <h3 style={{ fontSize: 18, margin: "0 0 7px" }}>{labels[business.slug] || business.name}</h3>
                  <p style={{ color: "#686860", fontSize: 13, lineHeight: 1.5, minHeight: 40, margin: "0 0 14px" }}>{descriptors[business.slug] || "Business workspace"}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, color: "#555", fontSize: 12, marginBottom: 16 }}>
                    <span>{stats.customers} clients</span><span>·</span><span>{stats.enquiries} enquiries</span><span>·</span><span>{stats.orders} orders</span>
                  </div>
                  <Link href={`/dashboard?business=${encodeURIComponent(business.slug)}`} style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open workspace</Link>
                </article>;
              })}
            </div>
          </section>
        </>
      ) : (
        <>
          <p style={{ margin: "0 0 12px" }}><Link href="/dashboard" style={{ color: "#555" }}>← All business workspaces</Link></p>
          <section style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 14, padding: 22, marginBottom: 20 }}>
            <p style={{ color: "#777", letterSpacing: 1.5, fontSize: 11, fontWeight: 700, margin: "0 0 7px" }}>BUSINESS WORKSPACE · {selected.role.replace("_", " ")}</p>
            <h2 style={{ margin: 0, fontSize: 25 }}>{labels[selected.slug] || selected.name}</h2>
            <p style={{ color: "#666", marginBottom: 0 }}>{descriptors[selected.slug] || "Business operations and administration"}</p>
          </section>
          <section style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18, marginBottom: 20 }}>
            <h3 style={{ fontSize: 18, margin: "0 0 7px" }}>Customer support</h3>
            <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5, margin: "0 0 13px" }}>Read and respond to customer conversations for {labels[selected.slug] || selected.name}.</p>
            <Link href="/dashboard/support" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open customer support</Link>
          </section>
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))", gap: 12 }}>
            {metricItems(activeStats || emptyStats, selected.slug).map(([label, value]) => <div key={label} style={{ background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 16 }}>
              <span style={{ color: "#777", fontSize: 13 }}>{label}</span><strong style={{ display: "block", fontSize: 25, marginTop: 6 }}>{value}</strong>
            </div>)}
          </section>

          <section style={{ marginTop: 24, background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18 }}>
            <h3 style={{ fontSize: 18, margin: "0 0 6px" }}>Website analytics · Last 30 days</h3>
            <p style={{ color: "#777", fontSize: 12, margin: "0 0 14px" }}>Website activity for {labels[selected.slug] || selected.name}; these are first-party event counts recorded by this platform.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(125px,1fr))", gap: 10 }}>
              {[
                ["Visitors", activeWebStats?.visitors || 0], ["Page views", activeWebStats?.pageViews || 0],
                ["WhatsApp clicks", activeWebStats?.whatsappClicks || 0], ["Enquiry clicks", activeWebStats?.enquiryClicks || 0],
                ["Product views", activeWebStats?.productViews || 0], ["Cart additions", activeWebStats?.cartAdds || 0],
                ["Checkout starts", activeWebStats?.checkoutStarts || 0],
              ].map(([label, value]) => <div key={label} style={{ background: "#f8f8f6", borderRadius: 9, padding: 13 }}>
                <span style={{ color: "#777", fontSize: 12 }}>{label}</span><strong style={{ display: "block", fontSize: 22, marginTop: 5 }}>{value}</strong>
              </div>)}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 22, marginTop: 20 }}>
              <div>
                <h4 style={{ fontSize: 13, margin: "0 0 10px" }}>Most viewed pages</h4>
                {(activeWebStats?.popularPages || []).length ? activeWebStats!.popularPages.map((item) => <div key={item.path} style={{ display: "flex", justifyContent: "space-between", gap: 12, borderBottom: "1px solid #eee", padding: "8px 0", fontSize: 12 }}><span style={{ overflowWrap: "anywhere" }}>{item.path}</span><strong>{item.views}</strong></div>) : <p style={{ color: "#888", fontSize: 12 }}>No page-view data recorded yet.</p>}
              </div>
              <div>
                <h4 style={{ fontSize: 13, margin: "0 0 10px" }}>Device types</h4>
                {(activeWebStats?.devices || []).length ? activeWebStats!.devices.map((item) => <div key={item.device} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #eee", padding: "8px 0", fontSize: 12 }}><span>{item.device}</span><strong>{item.visits}</strong></div>) : <p style={{ color: "#888", fontSize: 12 }}>No device data recorded yet.</p>}
              </div>
            </div>
          </section>

          {selected.slug === "creation" && <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Interior products &amp; inventory</h3>
            <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5 }}>Create products, manage size and colour variants, adjust stock without hardcoded quantity limits and upload private product photos. Photos are not published until explicitly approved.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Link href="/dashboard/creation-products" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Manage product catalogue &amp; stock</Link>
              <Link href="/dashboard/inventory?business=creation" style={{ display: "inline-block", background: "#fff", color: "#171717", border: "1px solid #ccc", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open stock movement ledger</Link>
            </div>
            <h3 style={{ fontSize: 18, marginTop: 24 }}>Interior design &amp; renovation media</h3>
            <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5 }}>Upload private room photos, design concepts, before-and-after pictures and renovation walkthrough videos against each service record.</p>
            <Link href="/dashboard/creation-media" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Manage interior photos &amp; videos</Link>
          </section>}
          {selected.slug === "autos" && <>
            <AutosManagementWorkspace canManage={selected.role !== "STAFF"} showCosts={selected.role !== "STAFF"} />
            <section style={{ marginTop: 26 }}>
              <h3 style={{ fontSize: 18 }}>Sales &amp; financial records</h3>
              <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5 }}>Manage customer vehicle sales, deposits, instalments, acquisition costs and vehicle profitability.</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <Link href="/dashboard/autos-sales" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Sales &amp; payments</Link>
                {selected.role !== "STAFF" && <Link href="/dashboard/autos-costs" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Acquisition &amp; vehicle costs</Link>}
                {selected.role !== "STAFF" && <Link href="/dashboard/autos-profitability" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Vehicle profitability</Link>}
              </div>
              <p style={{ color: "#777", fontSize: 12, lineHeight: 1.6, marginTop: 12 }}>Vehicle sales and payment records remain linked to customers and the Group finance ledger.</p>
            </section>
          </>}
          {selected.slug === "structural" && <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Civil engineering &amp; construction projects</h3>
            <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5 }}>Manage project enquiries, client-visible progress updates, internal site notes, drawings, plans, reports, photos and videos.</p>
            <Link href="/dashboard/structural-projects" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Manage Structural projects &amp; files</Link>
          </section>}
          {selected.slug === "management" && <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Management operations</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {[
                ["Talent & Representation", "/dashboard/talent"],
                ["Clients & Brands", "/dashboard/clients"],
                ["Bookings & Campaigns", "/dashboard/bookings"],
                ["Contracts", "/dashboard/contracts"],
                ["Payments", "/dashboard/payments"],
              ].map(([label, href]) => <Link key={href} href={href} style={{ background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>{label}</Link>)}
            </div>
          </section>}
          {selected.slug === "sweep-feet" && <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Cleaning operations</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {[
                ["Service enquiries", "/dashboard/services"],
                ["Cleaning products & stock", "/dashboard/products"],
                ["Orders", "/dashboard/orders"],
                ["Customers", "/dashboard/customers"],
                ["Inspections & scheduling", "/dashboard/inspections"],
                ["Money & profit", "/dashboard/finance"],
              ].map(([label, href]) => <Link key={href} href={href} style={{ background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>{label}</Link>)}
            </div>
          </section>}
          {["creation", "sweep-feet"].includes(selected.slug) && <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Inventory management</h3>
            <Link href={`/dashboard/inventory?business=${encodeURIComponent(selected.slug)}`} style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open stock movement ledger</Link>
          </section>}
          <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Customer orders</h3>
            <Link href="/dashboard/orders" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>View and update customer orders</Link>
          </section>
          {(access.isGroupAdmin || selected.role === "BUSINESS_ADMIN") && <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Payments</h3>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <Link href={`/dashboard/payment-settings?business=${encodeURIComponent(selected.slug)}`} style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Payment settings</Link>
              <Link href={`/dashboard/payment-verification?business=${encodeURIComponent(selected.slug)}`} style={{ display: "inline-block", background: "#fff", color: "#171717", border: "1px solid #ccc", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Verify bank transfers</Link>
            </div>
          </section>}
          <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Customer notifications</h3>
            <Link href={`/dashboard/notifications/outbox?business=${encodeURIComponent(selected.slug)}`} style={{ display: "inline-block", background: "#fff", color: "#171717", border: "1px solid #ccc", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>View this business notification queue</Link>
          </section>
          <section style={{ marginTop: 26 }}>
            <h3 style={{ fontSize: 18 }}>Finance & records</h3>
            <Link href={`/dashboard/ledger?business=${encodeURIComponent(selected.slug)}`} style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "11px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open finance & credit ledger</Link>
          </section>
          <p style={{ color: "#777", fontSize: 12, marginTop: 22, lineHeight: 1.6 }}>This overview shows records currently available in the shared database. Business modules are exposed only where the existing workflows have been connected to the shared membership checks; other business modules remain under consolidation.</p>
        </>
      )}

      <section style={{ marginBottom: 24, background: "#fff", border: "1px solid #e7e7e2", borderRadius: 12, padding: 18 }}>
        <h2 style={{ fontSize: 18, margin: "0 0 7px" }}>Website analytics &amp; Google SEO</h2>
        <p style={{ color: "#666", fontSize: 13, lineHeight: 1.5, margin: "0 0 13px" }}>Review visitor activity, page views, WhatsApp engagement, enquiries, orders and search visibility for your authorised businesses.</p>
        <Link href="/dashboard/analytics" style={{ display: "inline-block", background: "#171717", color: "#fff", padding: "10px 14px", borderRadius: 8, textDecoration: "none", fontSize: 13, fontWeight: 700 }}>Open website analytics</Link>
      </section>
      <footer style={{ marginTop: 34, borderTop: "1px solid #e5e5e0", paddingTop: 16, color: "#777", fontSize: 12 }}>
        Private administration · Business access is checked against your signed-in account and database membership.
      </footer>
    </main>
  );
}
