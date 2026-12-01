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
    descriptor: "Interior Design · Decoration · Space Planning · Renovation",
    summary: "Thoughtful spaces, considered details and interior products that bring a vision to life.",
    services: ["Interior Design", "Interior Decoration", "Space Planning", "Renovation", "3D Visualization"],
    mode: "commerce-and-services",
    accent: "Spaces shaped around you",
    whatsappNumber: "2347047751718"
  },
  {
    slug: "management",
    name: "YOU & I MANAGEMENT",
    descriptor: "Talent · PR · Marketing · Branding · Digital Media",
    summary: "Strategic representation and creative communication that helps people and businesses grow.",
    services: ["Talent Management and Representation", "Brand Management", "Public Relations", "Marketing and Promotions", "Digital Media", "Campaign Strategy", "Record Label"],
    mode: "services",
    accent: "Ideas with influence",
    whatsappNumber: "2349162534308"
  },
  {
    slug: "sweep-feet",
    name: "SWEEP FEET CLEANING SERVICES",
    descriptor: "Residential · Commercial · Deep Cleaning · Fumigation",
    summary: "Professional cleaning and care services for residential and commercial environments, alongside a separate cleaning-products shop.",
    services: ["Residential Cleaning", "Commercial Cleaning", "Deep Cleaning", "Post-Construction Cleaning", "Chair and Upholstery Washing", "Fumigation", "Monthly Scheduled Cleaning"],
    mode: "commerce-and-services",
    accent: "A cleaner standard",
    whatsappNumber: "2349139062893"
  },
  {
    slug: "autos",
    name: "YOU & I AUTOS",
    descriptor: "Vehicle Sourcing · Vehicle Supply · Rental",
    summary: "Automotive services for customers who need a vehicle sourced, supplied or rented, plus a separate marketplace for customers ready to buy.",
    services: ["Vehicle Sourcing", "Vehicle Supply", "Rental", "Buy a Vehicle", "Car Financing"],
    mode: "vehicles",
    accent: "The right vehicle, properly sourced",
    whatsappNumber: "2349162534308"
  },
  {
    slug: "structural",
    name: "STRUCTURAL",
    descriptor: "Civil Engineering · Construction · Project Delivery",
    summary: "Engineering and construction services grounded in planning, assessment and disciplined project delivery.",
    services: ["Civil Engineering", "Building and Construction", "Project Management", "Property Development", "Site Assessment and Consultation"],
    mode: "projects",
    accent: "Built on sound foundations",
    whatsappNumber: "2349162534308"
  }
];

export function getBusiness(slug: string) {
  return businesses.find((business) => business.slug === slug);
}
