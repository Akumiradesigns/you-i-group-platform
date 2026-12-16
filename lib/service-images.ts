const photos: Record<string, string> = {
  // YOU & I CREATION — selected premium service visuals.
  "creation|interior-design": "/services/creation-interior-design.webp",
  "creation|interior-decoration": "/services/creation-interior-decoration.webp",
  "creation|space-planning": "/services/creation-space-planning.webp",
  "creation|renovation": "/services/creation-renovation.webp",
  "creation|3d-visualization": "/services/creation-3d-visualization.webp",

  // SWEEP FEET — retain the approved service-to-photo assignments; replace compressed thumbnails.
  "sweep-feet|residential-cleaning": "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1400&q=90",
  "sweep-feet|commercial-cleaning": "/services/sweep-commercial-cleaning.webp",
  "sweep-feet|deep-cleaning": "/services/sweep-deep-cleaning.webp",
  "sweep-feet|post-construction-cleaning": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=90",
  "sweep-feet|chair-and-upholstery-washing": "/services/sweep-upholstery-washing.webp",
  "sweep-feet|fumigation": "/services/sweep-fumigation.webp",
  "sweep-feet|monthly-scheduled-cleaning": "/services/sweep-monthly-cleaning.webp",

  "management|management-overview": "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1600&q=90",
  "management|management-philosophy": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1600&q=90",
  "management|talent-management-and-representation": "https://www.multivu.com/players/English/8479054-new-pepsico-commercials-launch/image/CardiB_1548642327025-HR.jpg",
  "management|brand-management": "https://static.wixstatic.com/media/f4d120_b99939a5042d449d9e5deb3361911ff7~mv2.jpg/v1/fill/w_1400,h_1050,al_c,q_90/104.jpg",
  "management|public-relations": "https://www.mpcvfx.com/app/uploads/2023/10/13509-second-tour-01-1.jpg",
  "management|marketing-and-promotions": "https://d3q27bh1u24u2o.cloudfront.net/news/Messi_MKR3GCL.png",
  "management|marketing-promotions": "https://d3q27bh1u24u2o.cloudfront.net/news/Messi_MKR3GCL.png",
  "management|digital-media": "https://cliplay.co.il/images/services/video-production.jpg",
  "management|campaign-strategy": "https://images.squarespace-cdn.com/content/v1/6106f69ae9b0073c7ea8c9f0/966408c5-b0e8-4869-a808-0528a3a3ad5d/brand-brief-mood-board-commercial-photography-los-angeles.jpg",
  "management|record-label": "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=85",

  "autos|vehicle-sourcing": "https://www.ukcarsource.com/images/arrivals-page-hero.webp",
  "autos|vehicle-supply": "https://moveconnector.com/images/articles/exporting-car-from-uae.jpg",
  "autos|pre-order": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=90",
  "autos|rentals": "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=90",
  "autos|car-rentals": "https://images.pexels.com/photos/36377058/pexels-photo-36377058.jpeg?cs=srgb&dl=pexels-charlotteblackcarservice-36377058.jpg&fm=jpg",
  "autos|car-financing": "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=1400&q=90",
  "autos|rental": "https://www.aroojcarrental.ae/admin/image/daily-weekly-monthly-car-rentals-uae.webp",

  "structural|civil-engineering": "/structural/civil-engineering.jpg",
  "structural|building-and-construction": "/structural/building-construction.jpg",
  "structural|project-management": "/structural/project-management.jpg",
  "structural|property-development": "/structural/property-development.jpg",
  "structural|site-assessment-and-consultation": "https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1000&q=85"
};

export function serviceImage(businessSlug: string, serviceName: string) {
  const key = `${businessSlug}|${serviceName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  return photos[key];
}
