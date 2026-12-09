const photos: Record<string, string> = {
  // YOU & I CREATION — selected premium service visuals.
  "creation|interior-design": "https://sculptform.com/hubfs/Imported_Blog_Media/Upper-House_SB_100_landscape.jpg",
  "creation|interior-decoration": "https://images.squarespace-cdn.com/content/v1/58a9c86a37c581c0130f3589/1700570944216-RY4TD9M42TZUH7KI9NIG/LOUNGE_SCHEME%2B2.jpg",
  "creation|space-planning": "https://media.leaseleads.co/image/9d54dc81-0ba8-423b-a870-cdb01edc88d1/642ab399-fe4f-4987-9b51-900b610d8538.jpg",
  "creation|renovation": "https://images.squarespace-cdn.com/content/v1/64ed43ec29391a727fe6be52/9fa91c5f-b92d-403b-856a-9005a98a0c6f/before%2Band%2Bafter%2Bsplit%2Bscreen%2Bof%2Ba%2Bliving%2Broom%2Brenovation%2Bin%2Bclassic%2Bstyle%2C%2Bwhy%2Bdesign%2Bcomes%2Bbefore%2Bbuild%2C%2Bplush%2Bdesign%2Binteriors%2C%2Badelaide.jpeg",
  "creation|3d-visualization": "https://images.squarespace-cdn.com/content/v1/58a9c86a37c581c0130f3589/1718197148870-HO7AT44CK9R0CF3BQNUX/RECEPTION_A%2BTIME%2BGONE%2BBY%2BOPTION%2B1.jpg",

  // SWEEP FEET — retain the approved service-to-photo assignments; replace compressed thumbnails.
  "sweep-feet|residential-cleaning": "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1400&q=90",
  "sweep-feet|commercial-cleaning": "https://cdn.shopify.com/s/files/1/0680/4606/1707/files/professional_office_cleaning_and_workplace_success.webp?v=1778822729",
  "sweep-feet|deep-cleaning": "https://www.elitehousecleaning.org/hero-kitchen-deep-cleaning.jpg",
  "sweep-feet|post-construction-cleaning": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=90",
  "sweep-feet|chair-and-upholstery-washing": "https://dolunayyikama.com/assets/service_koltuk.png",
  "sweep-feet|fumigation": "https://images.pexels.com/photos/19789841/pexels-photo-19789841.jpeg?cs=srgb&dl=pexels-garda-pest-control-indonesia-895947270-19789841.jpg&fm=jpg",
  "sweep-feet|monthly-scheduled-cleaning": "https://brightstonecleaning.com/images/move-out-cleaning-cleaner.webp",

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
