"use client";

const items = [
  ["Home", "#autos-home"],
  ["Services", "#autos-services"],
  ["Buy a Vehicle", "#buy-vehicle"],
  ["About Us", "#autos-about"],
  ["Contact Us", "#autos-contact"],
] as const;

export default function AutosNavigation() {
  return (
    <div className="autos-navigation">
      <nav id="autos-primary-menu" className="autos-primary-menu" aria-label="Autos navigation">
        {items.map(([label, href]) => (
          <a key={href} href={href}>{label}</a>
        ))}
      </nav>
    </div>
  );
}
