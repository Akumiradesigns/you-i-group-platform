# Private administration portals

## Deployment boundary

The public group app remains the existing Netlify site at `https://you-i-group-platform.netlify.app`. Do not add staff login links, admin routes, or admin UI to that public app.

Create two independently deployed Netlify sites from dedicated application roots:
- Creation administration portal
- Management administration portal

Each portal must have its own site URL, deployment configuration, environment variables, auth callback/trusted-origin configuration, and host-only session cookies. Do not expose service credentials or database secrets to browser code.

## Authentication and authorisation

- Keep public sign-up disabled.
- Use invitation/provisioning only for staff accounts.
- Require a valid server-verified session on every private page and every write/read API that returns business-private data.
- Enforce business scope on the server, not by hiding navigation.
- Creation portal accepts only users explicitly assigned to the Creation business and permitted role.
- Management portal accepts only users explicitly assigned to the Management business and permitted role.
- A role in one portal must not grant access to the other portal.
- Group-wide administrators, if any, must be explicitly granted and audited.
- Deny by default; return 401 for unauthenticated requests and 403 for authenticated users without the required business permission.
- Add login throttling, secure cookie settings, CSRF/origin protections for mutations, audit logging, and security headers.
- Never store passwords in application tables or ask the owner to share passwords in chat.

## Data boundaries

- Creation portal manages only Creation products, product images, variants, inventory, orders, and customers.
- Management portal manages only Management talent, client, booking, campaign, contract, and payment records.
- Every query and mutation must include and verify the authenticated user's business scope.
- Do not mix Creation catalogue data with Management records.
- Keep the existing public catalogue API read-only and public only for active Creation catalogue data.

## Existing state and implementation sequence

- Public site and production database remain unchanged while portal work is developed on a feature branch.
- Existing Neon Auth identity for `youndicreation@gmail.com` is provisioned, but the application login and server-side authorisation are not yet implemented.
- First implement and test the Creation portal authentication and business-scoped product administration.
- Then implement Management as a separate deployment with its own permissions and data scope.
- Before launch, test unauthenticated access, wrong-business access, disabled accounts, direct API calls, and cross-portal session isolation.

## Deployment note

The GitHub repository currently contains the public Next.js application at its root. Netlify does not automatically create additional sites from new folders. The Creation and Management portals must each be connected as separate Netlify sites with their respective application root/base directory and build settings. Do not change the existing public site's base directory or production build settings.
