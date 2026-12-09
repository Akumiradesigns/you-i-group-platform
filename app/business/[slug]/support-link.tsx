"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BusinessSupportLink({ slug }: { slug: string }) {
  const pathname = usePathname();
  if (pathname.endsWith("/support")) return null;
  return (
    <Link href={`/business/${slug}/support`} aria-label="Open customer support" className="business-support-link">
      <span aria-hidden="true">✳</span>
      <span>Customer support</span>
      <style jsx>{`
        .business-support-link{position:fixed;z-index:40;right:18px;bottom:20px;display:flex;align-items:center;gap:10px;padding:13px 17px;border:1px solid #bda477;border-radius:999px;background:#111317;color:#f4f1eb;text-decoration:none;font-size:12px;font-weight:650;letter-spacing:.2px;box-shadow:0 8px 28px #0005}
        .business-support-link span:first-child{font-size:17px;color:#c3a779}
        .business-support-link:hover{background:#c3a779;color:#171512}
        .business-support-link:hover span:first-child{color:#171512}
        @media(max-width:600px){.business-support-link{right:14px;bottom:16px;padding:12px 15px}}
      `}</style>
    </Link>
  );
}
