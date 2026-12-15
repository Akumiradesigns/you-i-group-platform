"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const businesses = new Set(["creation", "management", "sweep-feet", "autos", "structural"]);
type EventName = "page_view" | "whatsapp_click" | "enquiry_click" | "product_view" | "add_to_cart" | "checkout_started";

function businessFor(pathname: string) {
  const slug = pathname.match(/^\/business\/([^/]+)/)?.[1] || "";
  return businesses.has(slug) ? slug : null;
}

function sessionId() {
  try {
    const key = "yi_analytics_session";
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID().replace(/-/g, "");
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return null;
  }
}

function track(eventName: EventName, pathname: string) {
  const businessSlug = businessFor(pathname);
  if (!businessSlug) return;
  const width = window.innerWidth;
  const deviceType = width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";

  void fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      businessSlug, eventName, path: pathname, sessionId: sessionId(),
      referrer: document.referrer || null, deviceType,
    }),
    keepalive: true,
  }).catch(() => undefined);
}

export default function WebsiteAnalytics() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    track("page_view", pathname);
    if (/\/(products?|vehicles?)\/[^/]+/.test(pathname)) track("product_view", pathname);

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      const control = target.closest("[data-analytics-event]");
      if (anchor?.getAttribute("href")?.includes("wa.me")) {
        track("whatsapp_click", window.location.pathname);
        return;
      }
      if (anchor?.getAttribute("href")?.startsWith("#enquiry")) {
        track("enquiry_click", window.location.pathname);
        return;
      }
      const buttonText = (control || target.closest("button"))?.textContent?.toLowerCase() || "";
      if (/add to cart|add to bag/.test(buttonText)) {
        track("add_to_cart", window.location.pathname);
        return;
      }
      const requested = control?.getAttribute("data-analytics-event");
      if (requested === "enquiry_click" || requested === "product_view" || requested === "add_to_cart" || requested === "checkout_started") {
        track(requested, window.location.pathname);
        return;
      }
      if (anchor?.getAttribute("href")?.startsWith("/checkout")) track("checkout_started", window.location.pathname);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname]);
  return null;
}
