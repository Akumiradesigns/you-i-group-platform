# YOU & I GROUP OF COMPANIES Platform

The clean foundation for a connected digital platform serving five specialist businesses.

## Current implementation
- Responsive group gateway and dedicated business profile routes.
- Shared business directory data model.
- PostgreSQL data model for businesses, staff memberships, customers, products, orders, service requests, project updates, payments, support conversations and audit logs.
- Shared Prisma client and repeatable seed data for the five businesses.
- SEO metadata and mobile-responsive styling.
- Approved product requirements and data/security rules documented under `docs/`.

## Businesses
- YOU & I Creation
- YOU & I Management
- Sweep Feet Cleaning Services
- YOU & I Autos
- Structural

## Local development
```bash
npm install
cp .env.example .env.local
# Set DATABASE_URL to a PostgreSQL database you control.
npm run db:validate
npm run db:generate
npm run db:migrate
npx prisma db seed
npm run dev
```

## Implementation status
The current repository contains the frontend foundation and initial database model. Customer authentication, guest OTP verification, live catalogue APIs, cart and checkout, payment-provider verification, order tracking, service workflows, staff administration, two-way live chat, native mobile apps, automated tests and deployment are not yet implemented or verified. Do not treat the platform as production-ready.

## Design protection
The existing live website and its original repository are not modified by this project. The current frontend is a preliminary implementation and has not been verified pixel-for-pixel against the approved website design. Do not replace or restyle the approved design without comparing it to the user's reference first.

## Security and cost controls
Production credentials must be stored in environment variables and never committed. Hosting, email, payment-gateway and other paid services require explicit approval before activation. Business WhatsApp numbers must be confirmed before service-booking links are enabled.
## Development deployment
The isolated development website is deployed through Cloudflare Workers.
