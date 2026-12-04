import { redirect } from "next/navigation";
import NotificationOutbox from "./notification-outbox";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

export default async function NotificationOutboxPage({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  const result = await getBusinessAccess();
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  const params = await searchParams;
  const business = (params.business || "").trim();
  if (business && !result.access.businesses.some((item) => item.slug === business)) {
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Business access denied</h1><p>This account is not authorised to view that notification queue.</p></main>;
  }
  return <NotificationOutbox business={business || undefined} />;
}
