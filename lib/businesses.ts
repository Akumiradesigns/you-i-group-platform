export type Business = {
  slug: string;
  name: string;
  descriptor: string;
  summary: string;
  services: string[];
  mode: "commerce-and-services" | "services" | "vehicles" | "projects";
  accent: string;
  whatsappNumber?: string;
  bookingEyebrow?: string;
  bookingTitle?: string;
  bookingDescription?: string;
  bookingButton?: string;
  contactEyebrow?: string;
  contactTitle?: string;
  contactDescription?: string;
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
    whatsappNumber: "2347047751718",
    bookingEyebrow: "PRIVATE DESIGN CONSULTATION",
    bookingTitle: "Let’s discuss the space you envision.",
    bookingDescription: "Share your property type, design preferences and project requirements. Our team will guide you through a considered consultation, site assessment where required, and a clear scope for the next stage.",
    bookingButton: "Book a Design Consultation",
    contactEyebrow: "LET’S CREATE YOUR SPACE",
    contactTitle: "Every remarkable space begins with a clear vision.",
    contactDescription: "Tell us what you would love to transform. From interior design and decoration to renovation and furnishing, we’ll help shape the right approach for your space."
  },
  {
    slug: "management",
    name: "YOU & I MANAGEMENT",
    descriptor: "Talent · PR · Marketing · Branding · Digital Media",
    summary: "Strategic representation and creative communication that helps people and businesses grow.",
    services: ["Talent Management and Representation", "Brand Management", "Public Relations", "Marketing and Promotions", "Digital Media", "Campaign Strategy", "Record Label"],
    mode: "services",
    accent: "Ideas with influence",
    whatsappNumber: "2349162534308",
    bookingEyebrow: "BRAND & TALENT CONSULTATION",
    bookingTitle: "Let’s put the right strategy behind your next move.",
    bookingDescription: "Tell us about your brand, talent or campaign objectives. Our team will review your brief and arrange a focused conversation around representation, positioning, public relations and growth.",
    bookingButton: "Book a Strategy Consultation",
    contactEyebrow: "LET’S BUILD WHAT’S NEXT",
    contactTitle: "Make your next move count.",
    contactDescription: "Whether you’re building a brand, seeking talent representation or planning a campaign, let’s discuss the objectives and develop a strategy with purpose."
  },
  {
    slug: "sweep-feet",
    name: "SWEEP FEET CLEANING SERVICES",
    descriptor: "Residential · Commercial · Deep Cleaning · Fumigation",
    summary: "Professional cleaning and care services for residential and commercial environments, alongside a separate cleaning-products shop.",
    services: ["Residential Cleaning", "Commercial Cleaning", "Deep Cleaning", "Post-Construction Cleaning", "Chair and Upholstery Washing", "Fumigation", "Monthly Scheduled Cleaning"],
    mode: "commerce-and-services",
    accent: "A cleaner standard",
    whatsappNumber: "2349139062893",
    bookingEyebrow: "CLEANING SERVICE ASSESSMENT",
    bookingTitle: "Let’s plan the right care for your space.",
    bookingDescription: "Tell us about your property, the areas that need attention and your preferred service. We’ll help determine the appropriate cleaning, upholstery care or fumigation service and arrange an assessment or schedule.",
    bookingButton: "Request a Cleaning Assessment",
    contactEyebrow: "LET’S REFRESH YOUR SPACE",
    contactTitle: "A cleaner, more cared-for space starts here.",
    contactDescription: "From routine and deep cleaning to post-construction care, chair washing and fumigation, share what you need and our team will recommend the right service."
  },
  {
    slug: "autos",
    name: "YOU & I AUTOS",
    descriptor: "Pre-Order · Vehicle Sourcing · Car Rentals",
    summary: "Automotive services for customers who need a vehicle sourced, supplied or rented, plus a separate marketplace for customers ready to buy.",
    services: ["Pre-Order", "Vehicle Sourcing", "Car Rentals", "Car Financing"],
    mode: "vehicles",
    accent: "The right vehicle, properly sourced",
    whatsappNumber: "2349162534308"
  },
  {
    slug: "structural",
    name: "STRUCTURAL",
    descriptor: "Civil Engineering · Construction · Project Delivery",
    summary: "We have a team of experienced and qualified professionals who can help you manage your construction project from start to finish. We also ensure that your project meets all safety and quality standards.",
    services: ["Civil Engineering", "Building and Construction", "Project Management", "Property Development", "Site Assessment and Consultation"],
    mode: "projects",
    accent: "Built on sound foundations",
    whatsappNumber: "2349162534308",
    bookingEyebrow: "PROJECT & SITE CONSULTATION",
    bookingTitle: "Let’s establish the right foundation for your project.",
    bookingDescription: "Share your project type, location and current stage. Our team will discuss your requirements and advise on the appropriate technical consultation, site assessment and project planning process.",
    bookingButton: "Request a Project Consultation",
    contactEyebrow: "LET’S PLAN YOUR PROJECT",
    contactTitle: "Bring your project into focus.",
    contactDescription: "From civil engineering and construction to project management and property development, let’s review your objectives and identify the right next steps."
  }
];

export function getBusiness(slug: string) {
  return businesses.find((business) => business.slug === slug);
}
