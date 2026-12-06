import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

// Keep the legacy Sweep Feet finance URL working, but send it to the
// unified FinanceEntry ledger. The old SweepFeetFinanceEntry table is not
// part of the shared schema.
export default function SweepFeetFinancePage() {
  redirect("/dashboard/ledger?business=sweep-feet");
}
