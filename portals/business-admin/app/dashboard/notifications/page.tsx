import { redirect } from "next/navigation";
import NotificationSettings from "./notification-settings";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

export default async function WhatsAppSettingsPage() {
  const result = await getBusinessAccess();
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  if (!result.access.isGroupAdmin) {
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Group Owner access required</h1><p>Only the Group Owner can configure notification recipients for all businesses.</p></main>;
  }
  return <NotificationSettings />;
}
