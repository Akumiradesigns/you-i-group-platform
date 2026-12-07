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

  "management|talent-management-and-representation": "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=85",
  "management|brand-management": "https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1000&q=85",
  "management|public-relations": "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1000&q=85",
  "management|marketing-and-promotions": "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1000&q=85",
  "management|digital-media": "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?auto=format&fit=crop&w=1000&q=85",
  "management|campaign-strategy": "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=85",
  "management|record-label": "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=85",

  "autos|vehicle-sourcing": "https://www.ukcarsource.com/images/arrivals-page-hero.webp",
  "autos|vehicle-supply": "https://moveconnector.com/images/articles/exporting-car-from-uae.jpg",
  "autos|pre-order": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=90",
  "autos|rentals": "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1400&q=90",
  "autos|car-rentals": "https://images.pexels.com/photos/36377058/pexels-photo-36377058.jpeg?cs=srgb&dl=pexels-charlotteblackcarservice-36377058.jpg&fm=jpg",
  "autos|car-financing": "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=1400&q=90",
  "autos|rental": "https://www.aroojcarrental.ae/admin/image/daily-weekly-monthly-car-rentals-uae.webp",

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
