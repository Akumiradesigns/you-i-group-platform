import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import SignOutButton from "./sign-out-button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");

  const allowedEmails = (process.env.CREATION_ADMIN_EMAILS || "")
    .split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
  const email = session.user.email?.toLowerCase() || "";

  if (!allowedEmails.includes(email)) {
    return (
      <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24 }}>
        <h1>Access not authorised</h1>
        <p>This account is signed in but has not been granted access to the You &amp; I Creation portal.</p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 900, margin: "8vh auto", padding: 24 }}>
      <p style={{ color: "#777", letterSpacing: 2, fontSize: 12, fontWeight: 700 }}>PRIVATE ADMINISTRATION</p>
      <h1>You &amp; I Creation</h1>
      <p>Signed in as {email}</p>
      <section style={{ marginTop: 32, padding: 24, background: "#fff", borderRadius: 14 }}>
        <h2>Product administration</h2>
        <p>The secure portal foundation is installed. Product creation, image uploads, variant pricing, stock and order tools will be enabled after the private deployment and database access checks are completed.</p>
        <p style={{ color: "#777", fontSize: 13 }}>No products or sample records have been created.</p>
      </section>
      <SignOutButton />
    </main>
  );
}
