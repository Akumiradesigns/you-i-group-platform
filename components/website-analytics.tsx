"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const businessSlugs = new Set(["creation", "management", "sweep-feet", "autos", "structural"]);
type EventName = "page_view" | "whatsapp_click" | "enquiry_click" | "product_view" | "add_to_cart" | "checkout_started" | "support_engagement";

function businessForPath(pathname: string, search = "") {
  const pathSlug = pathname.match(/^\/business\/([^/]+)/)?.[1] || "";
  const querySlug = new URLSearchParams(search).get("business") || "";
  const slug = pathSlug || querySlug;
  return businessSlugs.has(slug) ? slug : null;
}

function sessionId() {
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

function record(eventName: EventName, pathname: string, metadata?: Record<string, string>, businessSlugOverride?: string) {
  const businessSlug = businessSlugOverride && businessSlugs.has(businessSlugOverride)
    ? businessSlugOverride
    : businessForPath(pathname, window.location.search);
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
      sessionId: sessionId(),
      referrer: document.referrer || null,
      deviceType,
      metadata
    }),
    keepalive: true
  }).catch(() => undefined);
}

export default function WebsiteAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname) return;
    record("page_view", pathname);
    if (pathname === "/checkout") record("checkout_started", pathname);
    if (/\/(products?|vehicles?)\/[^/]+/.test(pathname)) record("product_view", pathname);

    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      const control = event.target.closest("[data-analytics-event]");
      const href = link?.getAttribute("href") || "";
      const interactionText = ((link || control || event.target.closest("button") || event.target).textContent || "").toLowerCase();
      const isEnquiryAction = /enquir|book (a )?(service|inspection|cleaning)|request (a )?quote|discuss|contact (the )?(team|our team)|speak with (our )?team|talk to (our )?team|start a conversation/.test(interactionText);
      if (/wa\\.me|api\\.whatsapp\\.com/i.test(href)) {
        record("whatsapp_click", window.location.pathname);
        if (isEnquiryAction) record("enquiry_click", window.location.pathname);
        return;
      }
      const requested = control?.getAttribute("data-analytics-event");
      const analyticsBusiness = control?.getAttribute("data-analytics-business") || undefined;
      if (requested === "support_engagement" || /support|help centre|help center|live chat/.test((link || control || event.target).textContent?.toLowerCase() || "")) {
        record("support_engagement", window.location.pathname, undefined, analyticsBusiness);
        return;
      }
      if (requested === "product_view") {
        record("product_view", window.location.pathname, {
          productId: control?.getAttribute("data-analytics-product-id") || "",
          productName: control?.getAttribute("data-analytics-product-name") || ""
        });
        return;
      }
      const buttonText = ((link || control || event.target.closest("button") || event.target).textContent || "").toLowerCase();
      if (requested === "enquiry_click" || isEnquiryAction || /enquir|book (a )?(service|inspection|cleaning)|request (a )?quote/.test(buttonText)) {
        record("enquiry_click", window.location.pathname);
      } else if (requested === "checkout_started" || /proceed to checkout|checkout/.test(buttonText)) {
        record("checkout_started", window.location.pathname);
      } else if (requested === "add_to_cart" || /add to cart|add to bag/.test(buttonText)) {
        record("add_to_cart", window.location.pathname);
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname]);

  return null;
}
