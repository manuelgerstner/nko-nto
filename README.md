<p align="center">
  <img src="nko-nto-frontend/public/nko-nto-logo.png" alt="nko-nto logo" width="240" />
</p>

# nko-nto

A self-hosted invoicing and expense tracking application for small businesses. Manage invoices, bills, contacts, exchange rates, and team members from a single web interface.

---

## Features

- **Dashboard** — at-a-glance overview: outstanding invoices, unpaid bills, net balance, and contact count
- **Invoices** — create, edit, and track outgoing invoices with line items, VAT, and statuses (Draft → Sent → Paid / Overdue / Cancelled)
- **Bills** — record incoming supplier bills with line items, categories, and statuses (Pending → Paid / Overdue / Cancelled)
- **Contacts** — manage customers and suppliers with address, VAT ID, and default currency
- **Exchange rates** — daily rates fetched automatically from the European Central Bank (ECB); manual fetch and historical backfill available
- **Multi-currency** — configure a primary and optional secondary currency; line items track the invoice/bill currency
- **Tax year** — choose between a regular calendar year (1 Jan – 31 Dec) or the South African tax year (1 Mar – 28/29 Feb)
- **Team** — invite additional users to your company workspace via single-use invite links
- **Data import** — bulk import contacts, invoices, and bills from XLSX/CSV files
- **API docs** — Swagger UI available at `/api/swagger-ui.html`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Material UI v9 |
| Backend | Spring Boot 3.3, Java 21 |
| Database | PostgreSQL 15 (Flyway migrations) |
| Auth | Amazon Cognito by default; the backend accepts any OpenID Connect provider |
| Web server | nginx + OWASP ModSecurity CRS WAF |

---

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- An [AWS](https://aws.amazon.com/) account for Amazon Cognito

---

## Cognito Setup

Create a user pool and web client with the included CloudFormation template:

```bash
aws cloudformation deploy --stack-name nko-nto --template-file infra/cognito.yaml
aws cloudformation describe-stacks --stack-name nko-nto --query 'Stacks[0].Outputs'
```

Note the `Region`, `UserPoolId` and `ClientId` outputs. These are identifiers, not secrets; the backend needs no AWS credentials.

To use an existing pool instead, it must use email as the username, verify email by code, and have a public client (no secret) with `ALLOW_USER_SRP_AUTH` and `ALLOW_REFRESH_TOKEN_AUTH`.

> Cognito's built-in email sender has a low daily limit. For more than occasional sign-ups, configure Amazon SES on the user pool.

### Using another identity provider

- **Backend:** no code changes. Point `AUTH_ISSUER_URI` and `AUTH_CLIENT_ID` at any OpenID Connect provider whose ID tokens contain `sub`, `email` and `email_verified`. Roles are stored in the database, not in the token.
- **Frontend:** implement the small interface documented in `src/auth/index.js` and export your provider there. No other file knows about Cognito.

---

## Self-Hosting with Docker Compose

### 1. Clone the repository

```bash
git clone <repo-url> nko-nto
cd nko-nto
```

### 2. Configure

```bash
cp docker-compose.example.yml docker-compose.yml
cp .env.example .env
```

Fill in `.env` with your domain, a strong database password and the Cognito stack outputs. Both copies are ignored by git.

### 3. Build and start

```bash
docker compose up -d --build
```

The frontend is served on port 80 (and 443 if HTTPS is configured). nginx proxies all `/api` requests to the backend container — no direct backend port exposure is needed in production.

### 4. First-time registration

1. Open the app in your browser.
2. Click **Sign up** and enter your name, company, email and password.
3. Enter the verification code sent to your email. This signs you in and creates your company workspace, with you as its admin.

Email addresses listed in `SUPER_ADMINS` always get admin access.

### Automatic deployment

To deploy from GitHub Actions on every push to `main`, see [deploy/README.md](deploy/README.md).

---

## HTTPS / TLS

The frontend Dockerfile uses the OWASP ModSecurity nginx image. For production HTTPS:

1. Obtain a certificate with certbot/Let's Encrypt (webroot mode works with `nginx-certs.conf`).
2. Mount the `/etc/letsencrypt` volume into the frontend container (already in the example above).
3. Use `nginx-ssl.conf.example` as a starting point for your nginx SSL server block.

---

## Environment Variables Reference

### Backend

Passed via `docker-compose.yml` → `backend.environment`:

| Variable | Default | Description |
|---|---|---|
| `DATABASE_HOST` | `localhost` | PostgreSQL hostname |
| `DATABASE_USER` | `postgres` | PostgreSQL username |
| `DATABASE_PW` | `postgres` | PostgreSQL password |
| `AUTH_ISSUER_URI` | *(required)* | OpenID Connect issuer, e.g. `https://cognito-idp.<region>.amazonaws.com/<user-pool-id>` |
| `AUTH_CLIENT_ID` | *(required)* | Client ID that ID tokens must be issued for |
| `SUPER_ADMINS` | *(empty)* | Comma-separated email addresses that always get admin access |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated origins allowed to call the API |

### Frontend

Passed as Docker build args (baked into the static build at image build time):

| Arg | Description |
|---|---|
| `VITE_API_BASE_URL` | Full URL to the backend API (e.g. `https://your-domain.com/api`) |
| `VITE_COGNITO_USER_POOL_ID` | Cognito user pool ID |
| `VITE_COGNITO_CLIENT_ID` | Cognito app client ID |

---

## Local Development

### Backend

Requires Java 21 and a running PostgreSQL instance with a database named `nko-nto`.

```bash
cd nko-nto-backend
export AUTH_ISSUER_URI=https://cognito-idp.<region>.amazonaws.com/<user-pool-id>
export AUTH_CLIENT_ID=<client-id>
./gradlew bootRun
```

The API starts on `http://localhost:10001/api`. Swagger UI is available at `http://localhost:10001/api/swagger-ui.html`.

### Frontend

```bash
cd nko-nto-frontend
npm install
npm run dev
```

Create `nko-nto-frontend/.env.local` with your local values:

```env
VITE_API_BASE_URL=http://localhost:10001/api
VITE_COGNITO_USER_POOL_ID=<user-pool-id>
VITE_COGNITO_CLIENT_ID=<client-id>
```

The dev server starts on `http://localhost:3000`.

---

## Migrating from Firebase

Earlier versions used Firebase Authentication. Passwords cannot be carried over, but company data can. Back up the database and deploy the new version. **Before** each existing user signs in, create their Cognito account and link it (signing up in the app would create a new, empty company):

```bash
aws cognito-idp admin-create-user --user-pool-id <pool-id> --username user@example.com \
  --user-attributes Name=email,Value=user@example.com Name=email_verified,Value=true \
  --message-action SUPPRESS --query "User.Attributes[?Name=='sub'].Value" --output text
aws cognito-idp admin-set-user-password --user-pool-id <pool-id> --username user@example.com \
  --password '<new-password>' --permanent
```

```sql
UPDATE app_user SET auth_uid = '<sub printed above>' WHERE email = 'user@example.com';
```

Then delete `nko-nto-backend/src/main/resources/firebase-config.json` and revoke that key in the Firebase console.

---

## Team Invitations

To add more users to your company workspace:

1. Go to **Settings → Team**.
2. Click **Generate invite link** — a single-use link is created and copied to your clipboard automatically.
3. Share the link with the new team member.
4. They open the link, sign up, verify their email, and are automatically added to your company with the `USER` role.

Invite links expire after 7 days and can only be used once.

---

## Exchange Rates

Rates are fetched daily from the [European Central Bank SDMX API](https://data-api.ecb.europa.eu) and stored relative to EUR (1 EUR = X foreign currency). The currencies to track are configured in `application.yml` under `nkonto.currencies`.

From **Settings → Exchange Rates** you can also:
- **Fetch Now** — trigger an immediate fetch of the latest rates
- **Backfill** — import historical daily rates for a given currency and date range

---

## Project Structure

```
nko-nto/
├── docker-compose.example.yml
├── deploy/                     Server files for GitHub Actions deployment
├── infra/cognito.yaml           CloudFormation template for the Cognito user pool
├── nko-nto-frontend/            React + Vite SPA
│   ├── src/
│   │   ├── pages/               Route-level page components
│   │   ├── sections/            Feature-level view components
│   │   ├── utils/api.js         Axios client (attaches the ID token to every request)
│   │   └── auth/                Auth provider interface + Cognito implementation
│   ├── nginx.conf               nginx config (proxies /api → backend container)
│   └── Dockerfile               Multi-stage: Vite build → OWASP ModSecurity nginx
└── nko-nto-backend/             Spring Boot REST API
    ├── src/main/java/de/nkotech/nkonto/
    │   ├── controller/          REST endpoints (invoices, bills, contacts, auth, …)
    │   ├── service/             Business logic
    │   ├── persistence/         JPA entities + Spring Data repositories
    │   └── security/            OIDC token handling + roles
    ├── src/main/resources/
    │   ├── application.yml      App configuration
    │   └── db/migration/        Flyway SQL migrations
    └── Dockerfile               Multi-stage: Gradle build → slim JRE image
```
