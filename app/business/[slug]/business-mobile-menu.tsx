"use client";

import Link from "next/link";
import { useState } from "react";

export default function BusinessMobileMenu({ slug, mode }: { slug: string; mode: string }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="landing-mobile-menu">
      <button
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="landing-mobile-menu-toggle"
      >
        <span className="landing-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
      {open && (
        <nav className="landing-mobile-links" aria-label="Mobile navigation">
          <a href="#business-home" onClick={close}>Home</a>
          <a href="#business-services" onClick={close}>Services</a>
          {mode === "commerce-and-services" && <a href="#business-products" onClick={close}>Products</a>}
          {slug === "creation" && <a href="#creation-project-gallery" onClick={close}>Our Projects</a>}
          {slug === "sweep-feet" && <a href="#sweep-feet-job-gallery" onClick={close}>Our Work</a>}
          {mode === "vehicles" && <a href="#business-products" onClick={close}>Buy a Vehicle</a>}
          <a href="#enquiry" onClick={close}>Contact</a>
          <Link href={`/business/${slug}/support`} onClick={close}>Customer Support</Link>
        </nav>
      )}
    </div>
  );
}
