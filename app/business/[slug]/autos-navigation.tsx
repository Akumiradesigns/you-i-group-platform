"use client";

import { useState } from "react";

const items = [
  ["Home", "#autos-home"],
  ["Services", "#autos-services"],
  ["Buy a Vehicle", "#buy-vehicle"],
  ["About Us", "#autos-about"],
  ["Contact Us", "#autos-contact"],
] as const;

export default function AutosNavigation() {
  const [open, setOpen] = useState(false);

  return (
    <div className="autos-navigation">
      <button
        type="button"
        className="autos-menu-toggle"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls="autos-primary-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span />
        <span />
        <span />
        <b>{open ? "Close" : "Menu"}</b>
      </button>
      <nav id="autos-primary-menu" className={open ? "autos-primary-menu is-open" : "autos-primary-menu"} aria-label="Autos navigation">
        {items.map(([label, href]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
        ))}
      </nav>
    </div>
  );
}
