const photos: Record<string, string> = {
  "creation|interior-design": "/services/creation-interior-design.webp",
  "creation|interior-decoration": "/services/creation-interior-decoration.webp",
  "creation|space-planning": "/services/creation-space-planning.webp",
  "creation|renovation": "/services/creation-renovation.webp",
  "creation|3d-visualization": "/services/creation-3d-visualization.webp",

  // Keep the existing in-app photographs for Residential and Post-Construction Cleaning.
  "sweep-feet|residential-cleaning": "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=85",
  "sweep-feet|commercial-cleaning": "/services/sweep-commercial-cleaning.webp",
  "sweep-feet|deep-cleaning": "/services/sweep-deep-cleaning.webp",
  "sweep-feet|post-construction-cleaning": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1000&q=85",
  "sweep-feet|chair-and-upholstery-washing": "/services/sweep-upholstery-washing.webp",
  "sweep-feet|fumigation": "/services/sweep-fumigation.webp",
  "sweep-feet|monthly-scheduled-cleaning": "/services/sweep-monthly-cleaning.webp",

  "management|talent-management-and-representation": "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=85",
  "management|brand-management": "https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1000&q=85",
  "management|public-relations": "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1000&q=85",
  "management|marketing-and-promotions": "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1000&q=85",
  "management|digital-media": "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=1000&q=85",
  "management|campaign-strategy": "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=85",
  "management|record-label": "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=85",

  "autos|vehicle-sourcing": "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=85",
  "autos|vehicle-supply": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=85",
  "autos|rental": "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1000&q=85",

  "structural|civil-engineering": "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1000&q=85",
  "structural|building-and-construction": "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=85",
  "structural|project-management": "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1000&q=85",
  "structural|property-development": "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85",
  "structural|site-assessment-and-consultation": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1000&q=85"
};

export function serviceImage(businessSlug: string, serviceName: string) {
  const key = `${businessSlug}|${serviceName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  return photos[key];
}
