export type Business = {
  slug: string;
  name: string;
  descriptor: string;
  summary: string;
  services: string[];
  mode: "commerce-and-services" | "services" | "vehicles" | "projects";
  accent: string;
  whatsappNumber?: string;
};

export const businesses: Business[] = [
  {
    slug: "creation",
    name: "YOU & I CREATION",
    descriptor: "Interior Design · Décor · Renovation",
    summary: "Thoughtful spaces, considered details and interior products that bring a vision to life.",
    services: ["Interior design", "Interior decoration", "Renovation", "Interior furnishings and products"],
    mode: "commerce-and-services",
    accent: "Spaces shaped around you",
    whatsappNumber: "2347047751718"
  },
  {
    slug: "management",
    name: "YOU & I MANAGEMENT",
    descriptor: "Talent · PR · Marketing · Branding · Digital Media",
    summary: "Strategic representation and creative communication that helps people and businesses grow.",
    services: ["Talent management and representation", "Public relations", "Brand management", "Marketing and promotions", "Digital media"],
    mode: "services",
    accent: "Ideas with influence",
    whatsappNumber: "2347042711494"
  },
  {
    slug: "sweep-feet",
    name: "SWEEP FEET CLEANING SERVICES",
    descriptor: "Cleaning · Upholstery · Fumigation",
    summary: "Professional cleaning solutions for residential and commercial spaces, with products for everyday care.",
    services: ["Residential and commercial cleaning", "Deep cleaning", "Chair and upholstery washing", "Post-construction cleaning", "Fumigation", "Cleaning products"],
    mode: "commerce-and-services",
    accent: "A cleaner standard"
  },
  {
    slug: "autos",
    name: "YOU & I AUTOS",
    descriptor: "Vehicle Sourcing · Vehicle Supply · Rental",
    summary: "Automotive services for customers who need a vehicle sourced, supplied or rented, plus a separate marketplace for customers ready to buy.",
    services: ["Vehicle Sourcing", "Vehicle Supply", "Rental"],
    mode: "vehicles",
    accent: "The right vehicle, properly sourced"
  },
  {
    slug: "structural",
    name: "STRUCTURAL",
    descriptor: "Civil Engineering · Construction · Project Delivery",
    summary: "Engineering and construction services grounded in planning, assessment and disciplined project delivery.",
    services: ["Civil engineering", "Building and construction", "Project management", "Property development", "Site assessment and consultation"],
    mode: "projects",
    accent: "Built on sound foundations"
  }
];

export function getBusiness(slug: string) {
  return businesses.find((business) => business.slug === slug);
}
