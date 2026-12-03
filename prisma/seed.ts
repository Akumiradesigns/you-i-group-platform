import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const businesses = [
  { slug: "creation", name: "YOU & I CREATION" },
  { slug: "management", name: "YOU & I MANAGEMENT" },
  { slug: "sweep-feet", name: "SWEEP FEET CLEANING SERVICES" },
  { slug: "autos", name: "YOU & I AUTOS" },
  { slug: "structural", name: "STRUCTURAL" }
];

async function main() {
  for (const business of businesses) {
    await prisma.business.upsert({
      where: { slug: business.slug },
      update: { name: business.name },
      create: business
    });
  }
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
