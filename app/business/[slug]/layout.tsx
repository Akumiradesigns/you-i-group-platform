import BusinessSupportLink from "./support-link";

export default async function BusinessLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <>{children}<BusinessSupportLink slug={slug} /></>;
}
