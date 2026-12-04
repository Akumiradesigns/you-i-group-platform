import { redirect } from "next/navigation";
import GroupOrdersManager from "./orders-manager";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const result = await getBusinessAccess();
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  return <GroupOrdersManager />;
}
