import Link from "next/link";
import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

type Row = {
  slug: string;
  name: string;
  revenue: string;
  cashReceived: string;
  creditIssued: string;
  outflows: string;
  outstandingCredit: string;
};

const money = (kobo: string | number | bigint) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 })
    .format(Number(kobo || 0) / 100);

export default async function GroupFinancePage() {
  const access = await getBusinessAccess();
  if (!access.ok) {
    if (access.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 760, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{access.error}</p></main>;
  }
  if (!access.access.isGroupAdmin) {
    return <main style={{ maxWidth: 760, margin: "10vh auto", padding: 24 }}><h1>Group Owner access required</h1><p>This consolidated financial report is restricted to the Group Owner.</p><Link href="/dashboard">Return to dashboard</Link></main>;
  }
  if (!process.env.DATABASE_URL) {
    return <main style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}><h1>Group finance overview</h1><p role="alert">The finance database is not configured.</p><Link href="/dashboard">← Dashboard</Link></main>;
  }

  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`
    WITH monthly AS (
      SELECT f."businessId",
        COALESCE(SUM(f."amountKobo") FILTER (WHERE f."entryType" = 'REVENUE_RECOGNIZED'), 0)::text AS revenue,
        COALESCE(SUM(f."amountKobo") FILTER (WHERE f."entryType" IN ('CASH_RECEIPT','CREDIT_REPAYMENT')), 0)::text AS "cashReceived",
        COALESCE(SUM(f."amountKobo") FILTER (WHERE f."entryType" = 'CREDIT_ISSUED'), 0)::text AS "creditIssued",
        COALESCE(SUM(f."amountKobo") FILTER (WHERE f."entryType" IN ('DIRECT_COST','EXPENSE','SUPPLIER_PAYMENT','TALENT_PAYOUT')), 0)::text AS outflows
      FROM public."FinanceEntry" f
      WHERE f."occurredAt" >= DATE_TRUNC('month', NOW())
        AND f."occurredAt" < DATE_TRUNC('month', NOW()) + INTERVAL '1 month'
      GROUP BY f."businessId"
    ),
    credit AS (
      SELECT f."businessId",
        GREATEST(COALESCE(SUM(f."amountKobo") FILTER (WHERE f."entryType" = 'CREDIT_ISSUED'), 0)
          - COALESCE(SUM(a."amountKobo"), 0), 0)::text AS outstanding
      FROM public."FinanceEntry" f
      LEFT JOIN public."FinanceCreditAllocation" a ON a."creditEntryId" = f."id"
      GROUP BY f."businessId"
    )
    SELECT b."slug", b."name",
      COALESCE(m.revenue, '0') AS revenue,
      COALESCE(m."cashReceived", '0') AS "cashReceived",
      COALESCE(m."creditIssued", '0') AS "creditIssued",
      COALESCE(m.outflows, '0') AS outflows,
      COALESCE(c.outstanding, '0') AS "outstandingCredit"
    FROM public."Business" b
    LEFT JOIN monthly m ON m."businessId" = b."id"
    LEFT JOIN credit c ON c."businessId" = b."id"
    WHERE b."isActive" = true
    ORDER BY b."name" ASC
  ` as Row[];

  const totals = rows.reduce((t, r) => ({
    revenue: t.revenue + BigInt(r.revenue),
    cashReceived: t.cashReceived + BigInt(r.cashReceived),
    creditIssued: t.creditIssued + BigInt(r.creditIssued),
    outflows: t.outflows + BigInt(r.outflows),
    outstandingCredit: t.outstandingCredit + BigInt(r.outstandingCredit),
  }), { revenue: 0n, cashReceived: 0n, creditIssued: 0n, outflows: 0n, outstandingCredit: 0n });

  return <main style={{ maxWidth: 1180, margin: "0 auto", padding: "30px 18px 64px" }}>
    <Link href="/dashboard" style={{ color: "#555", textDecoration: "none" }}>← Group dashboard</Link>
    <header style={{ margin: "22px 0 24px" }}>
      <p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700 }}>GROUP OWNER REPORT</p>
      <h1 style={{ margin: "0 0 8px", fontSize: 30 }}>Consolidated finance</h1>
      <p style={{ color: "#666", margin: 0 }}>Current-month financial activity across all active businesses, plus outstanding customer credit across all dates. Amounts are in Nigerian naira.</p>
    </header>
    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginBottom: 26 }}>
      {[
        ["Revenue recorded this month", money(totals.revenue)],
        ["Cash received this month", money(totals.cashReceived)],
        ["Credit issued this month", money(totals.creditIssued)],
        ["Outflows this month", money(totals.outflows)],
        ["Outstanding customer credit", money(totals.outstandingCredit)],
      ].map(([label, value]) => <article key={label} style={{ border: "1px solid #e5e5df", borderRadius: 12, background: "#fff", padding: 16 }}>
        <span style={{ color: "#666", fontSize: 13 }}>{label}</span>
        <strong style={{ display: "block", fontSize: 21, marginTop: 9 }}>{value}</strong>
      </article>)}
    </section>
    <section style={{ background: "#fff", border: "1px solid #e5e5df", borderRadius: 12, padding: 18 }}>
      <h2 style={{ fontSize: 19, margin: "0 0 14px" }}>Business breakdown</h2>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Business", "Revenue", "Cash received", "Credit issued", "Outflows", "Outstanding credit"].map(x => <th key={x} style={{ textAlign: "left", padding: 11, borderBottom: "1px solid #ddd", whiteSpace: "nowrap" }}>{x}</th>)}</tr></thead>
          <tbody>{rows.map(r => <tr key={r.slug}>
            <td style={{ padding: 11, borderBottom: "1px solid #eee", fontWeight: 700 }}>{r.name}</td>
            <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{money(r.revenue)}</td>
            <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{money(r.cashReceived)}</td>
            <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{money(r.creditIssued)}</td>
            <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{money(r.outflows)}</td>
            <td style={{ padding: 11, borderBottom: "1px solid #eee" }}>{money(r.outstandingCredit)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {!rows.length && <p style={{ color: "#777" }}>No active business records were found.</p>}
    </section>
    <p style={{ color: "#777", fontSize: 12, lineHeight: 1.6, marginTop: 16 }}>This report summarizes entries recorded in the finance ledger. It does not treat orders as revenue or cash received. Outstanding credit is calculated from issued credit invoices less repayments allocated to those invoices.</p>
    <Link href="/dashboard/ledger" style={{ display: "inline-block", marginTop: 8, color: "#222" }}>Open individual business ledgers →</Link>
  </main>;
}
