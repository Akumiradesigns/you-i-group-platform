import { notFound } from "next/navigation";
import { getBusiness } from "@/lib/businesses";
import SupportPage from "@/app/support/support-page";

export const dynamic = "force-dynamic";

export default async function BusinessSupportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) notFound();
  return <SupportPage initialBusinessSlug={business.slug} />;
}
