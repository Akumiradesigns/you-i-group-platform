"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const businessSlugs = new Set(["creation", "management", "sweep-feet", "autos", "structural"]);
type EventName = "page_view" | "whatsapp_click" | "enquiry_click" | "product_view" | "add_to_cart" | "checkout_started";

function getBusinessSlug(pathname: string) {
  const match = pathname.match(/^\/business\/([^/]+)/);
  const slug = match?.[1] || "";
  return businessSlugs.has(slug) ? slug : null;
}

function getSessionId() {
  try {
    const key = "yi_analytics_session";
    let value = sessionStorage.getItem(key);
    if (!value) {
      value = crypto.randomUUID().replace(/-/g, "");
      sessionStorage.setItem(key, value);
    }
    return value;
  } catch {
    return null;
  }
}

function sendEvent(eventName: EventName, pathname: string, metadata?: Record<string, string>) {
  const businessSlug = getBusinessSlug(pathname);
  if (!businessSlug) return;

  const width = window.innerWidth;
  const deviceType = width < 640 ? "mobile" : width < 1024 ? "tablet" : "desktop";

  void fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      businessSlug,
      eventName,
      path: pathname,
      sessionId: getSessionId(),
      referrer: document.referrer || null,
      deviceType,
      metadata,
    }),
    keepalive: true,
  }).catch(() => undefined);
}

export default function WebsiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    sendEvent("page_view", pathname);
    if (/\\/(products?|vehicles?)\\/[^/]+/.test(pathname)) sendEvent("product_view", pathname);

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest("a");
      const control = target.closest("[data-analytics-event]");
      const currentPath = window.location.pathname;

      if (link?.getAttribute("href")?.includes("wa.me")) {
        sendEvent("whatsapp_click", currentPath);
        return;
      }

      const buttonText = (control || target.closest("button"))?.textContent?.toLowerCase() || "";
      if (/add to cart|add to bag/.test(buttonText)) {
        sendEvent("add_to_cart", window.location.pathname);
        return;
      }
      const requestedEvent = control?.getAttribute("data-analytics-event");
      if (
        requestedEvent === "enquiry_click" ||
        requestedEvent === "product_view" ||
        requestedEvent === "add_to_cart" ||
        requestedEvent === "checkout_started"
      ) {
        sendEvent(requestedEvent, currentPath);
      }
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [pathname]);

  return null;
}
