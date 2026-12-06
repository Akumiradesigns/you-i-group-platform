import { redirect } from "next/navigation";

export default function LegacyAutosManagementRoute() {
  redirect("/dashboard?business=autos");
}
