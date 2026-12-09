"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BusinessSupportLink({ slug }: { slug: string }) {
  const pathname = usePathname();
  if (pathname.endsWith("/support")) return null;

  return (
    <Link
      href={`/business/${slug}/support`}
      aria-label="Open customer support chat"
      title="Customer support"
      style={{
        position: "fixed",
        right: "20px",
        bottom: "28px",
        zIndex: 1000,
        width: "48px",
        height: "48px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#bda477",
        textDecoration: "none",
        background: "rgba(17, 19, 23, 0.92)",
        border: "1px solid rgba(189, 164, 119, 0.75)",
        borderRadius: "50%",
        boxShadow: "0 4px 18px rgba(0,0,0,0.22)",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <svg
        aria-hidden="true"
        width="25"
        height="25"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-1.5 2v-5.2A7.5 7.5 0 1 1 20 11.5Z" />
        <path d="M8 11h8M8 14.5h5" />
      </svg>
    </Link>
  );
}
