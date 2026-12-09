"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BusinessSupportLink({ slug }: { slug: string }) {
  const pathname = usePathname();
  if (pathname.endsWith("/support")) return null;

  return (
    <Link
      href={`/business/${slug}/support`}
      aria-label="Chat with customer support"
      title="Customer support"
      style={{
        position: "fixed",
        right: "20px",
        bottom: "28px",
        zIndex: 1000,
        width: "68px",
        height: "68px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        textDecoration: "none",
        background: "#fff",
        border: "1px solid #c8a477",
        borderRadius: "50%",
        boxShadow: "0 4px 18px rgba(0,0,0,0.2)",
        WebkitTapHighlightColor: "transparent",
      }}
    >
      <svg aria-hidden="true" width="62" height="62" viewBox="0 0 128 128" fill="none">
        <path d="M14 128c2-27 16-42 36-50l14-5 14 5c20 8 34 23 36 50H14Z" fill="#F2F2F2"/>
        <path d="m48 79 16 17 16-17-8-10H56l-8 10Z" fill="#E4E4E4"/>
        <path d="m64 91 10 9-6 28H60l-6-28 10-9Z" fill="#40579A"/>
        <path d="M30 34c0-20 14-30 34-30s34 10 34 30v30c0 23-14 38-34 38S30 87 30 64V34Z" fill="#FFCCA9"/>
        <path d="M30 40C28 16 43 5 64 5c21 0 36 12 34 36-10-3-18-12-21-22-12 13-29 20-47 21Z" fill="#BD936B"/>
        <path d="M43 42c7-5 14-5 21 0M64 42c7-5 14-5 21 0" stroke="#B88B62" strokeWidth="4" strokeLinecap="round"/>
        <circle cx="50" cy="51" r="5" fill="#69402D"/><circle cx="78" cy="51" r="5" fill="#69402D"/>
        <path d="M56 70c2 7 14 7 16 0" fill="#E62B2B"/>
        <rect x="22" y="32" width="12" height="37" rx="6" fill="#303030"/>
        <rect x="94" y="32" width="12" height="37" rx="6" fill="#303030"/>
        <path d="M24 40c-9 0-12 5-12 14s4 14 12 14M104 40c9 0 12 5 12 14s-4 14-12 14" fill="#444"/>
        <path d="M100 66c0 16-8 22-22 22H70" stroke="#303030" strokeWidth="4" strokeLinecap="round"/>
        <rect x="60" y="84" width="19" height="8" rx="4" fill="#303030"/>
      </svg>
    </Link>
  );
}
