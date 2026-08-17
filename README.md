# OpenTicketX
[![FOSSA Status](https://app.fossa.com/api/projects/git%2Bgithub.com%2Fjigarladhava%2FOpenTicketX.svg?type=shield)](https://app.fossa.com/projects/git%2Bgithub.com%2Fjigarladhava%2FOpenTicketX?ref=badge_shield)


**OpenTicketX** is an open-source Maintenance Ticketing & SLA platform. Monorepo implementation with SLA tracking, penalties, geo-fenced site visits, proof uploads, and reporting.

## Tech Stack

- Backend: NestJS + TypeScript + Prisma + PostgreSQL + Redis + MinIO
- Web Admin: Next.js 14 + Ant Design
- Mobile: Flutter (Android-focused)
- Infra: Docker Compose

## Implemented Features

### Backend

- Auth and RBAC
  - JWT login, refresh token rotation, logout
  - Role-based access guards
- Master Data APIs
  - Users, Vendors, Tender Types, Sites, Instruments
  - Contracts with penalty rules
  - SLA Profiles and Working Hours Profiles
- Ticket Management
  - Full ticket CRUD
  - Ticket lifecycle transitions:
    - `NEW -> ASSIGNED -> SITE_VISIT_STARTED -> UNDER_RECTIFICATION -> WAITING -> RESOLVED -> VERIFIED -> CLOSED`
  - SLA pause/resume with reason and event logs
- SLA Engine
  - SLA timer processor
  - Breach/warning detection
  - SLA event log APIs
- Site Visits
  - Check-in/check-out with GPS
  - Haversine geo-fence validation
  - Override reason support
- Proof / Evidence
  - File upload endpoint
  - MinIO integration
  - Basic EXIF flow and SHA256 hash generation
- Penalty Engine
  - Penalty calculation APIs and workflows
  - Review/approve/reject/waive actions
  - Billing-cycle aggregation
  - Hourly/daily processor hooks
- Notifications
  - In-app notifications
  - Email service + templates
  - Push service scaffold
- Dashboard and Reports
  - Dashboard KPIs
  - SLA breach report
  - Penalty summary report
  - Vendor performance report
- Integrations
  - SCADA webhook for auto-ticket creation
- Scheduled Jobs (Cron)
  - SLA timer updates (every minute)
  - Contract expiry check (daily)
  - SLA digest generation (daily)
  - Notification cleanup (weekly)
- Tests
  - Unit tests (services/utilities)
  - E2E auth-guard checks

### Web Admin

- Login page
- Dashboard page
- Tickets list and ticket detail
- Vendors, Contracts, Sites, Instruments management pages
- SLA monitoring page
- Penalty review page
- Reports page
- Users and Settings pages
- Shared hooks/utils and reusable status components

### Mobile (Flutter)

- Login screen
- Home dashboard screen
- Ticket list screen
- Ticket detail screen
- Site visit check-in/check-out screen
- Core wrappers for:
  - Offline storage
  - GPS service
  - Camera service

## Project Structure

```
openticketx/
  backend/
  web/
  mobile/
  docker-compose.yml
  .env.example
```

## Prerequisites

- Node.js 20+
- npm 10+
- Docker Desktop
- Flutter SDK 3.x (for mobile)
- Android Studio (for emulator/device tools)

## Environment Setup

1. Create backend env file:

PowerShell:

```powershell
Copy-Item .env.example backend/.env
```

2. Review and adjust values in `backend/.env` if needed.

## Run the System (Recommended Local Dev Flow)

### 1) Start infrastructure containers

```bash
docker compose up -d postgres redis minio minio-setup
```

Services started:
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`
- MinIO API: `localhost:9000`
- MinIO Console: `localhost:9001`

### 2) Start backend

```bash
cd backend
npm install --ignore-scripts
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run start:dev
```

Backend URLs:
- API base: `http://localhost:3000/api`
- Swagger docs: `http://localhost:3000/api/docs`

### 3) Start web admin

```bash
cd web
npm install --ignore-scripts
npm run dev -- -p 3001
```

Web URL:
- `http://localhost:3001`

### 4) Start mobile app

```bash
cd mobile
flutter pub get
flutter run
```

Notes:
- Android emulator default backend URL is already set to `http://10.0.2.2:3000`.
- For physical device testing, update API base URL in `mobile/lib/core/network/api_client.dart` to your machine LAN IP.

## Default Credentials (Seed Data)

### Organization Users

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@openticketx.com` | `Admin@123` |
| Manager | `manager@openticketx.com` | `Manager@123` |
| Field Engineer | `engineer@openticketx.com` | `Engineer@123` |

### Contractor Vendors & Employees

| Vendor | Code | Role | Email | Password |
|--------|------|------|-------|----------|
| **ABC Technologies Pvt Ltd** | VND-001 | Manager | `manager@vendor1.com` | `Vendor1@123` |
| | | Engineer | `engineer1@vendor1.com` | `Vendor1@123` |
| | | Engineer | `engineer2@vendor1.com` | `Vendor1@123` |
| **TechServe Solutions** | VND-002 | Manager | `manager@vendor2.com` | `Vendor2@123` |
| | | Engineer | `engineer1@vendor2.com` | `Vendor2@123` |
| | | Engineer | `engineer2@vendor2.com` | `Vendor2@123` |
| **Industrial Services Co** | VND-003 | Manager | `manager@vendor3.com` | `Vendor3@123` |
| | | Engineer | `engineer1@vendor3.com` | `Vendor3@123` |
| **Maintenance Pros** | VND-004 | Manager | `manager@vendor4.com` | `Vendor4@123` |
| | | Engineer | `engineer1@vendor4.com` | `Vendor4@123` |

## Useful Commands

### Backend

```bash
cd backend
npx nest build
npm test
npm run test:e2e
```

### Web

```bash
cd web
npx next build
```

### Prisma

```bash
cd backend
npx prisma studio
```

## SCADA Webhook Example

Endpoint:

`POST /api/integrations/scada/webhook`

Optional header:

`x-scada-secret: <SCADA_WEBHOOK_SECRET>`

Sample body:

```json
{
  "siteCode": "SITE-001",
  "subject": "PLC Communication Lost",
  "description": "Auto event from SCADA",
  "priority": "HIGH",
  "failureType": "COMMUNICATION_FAILURE",
  "instrumentCodes": ["INST-001"]
}
```

## Testing

See [TESTING.md](TESTING.md) for full instructions on running automated tests across backend, web, and mobile.

Quick start:

```bash
# Backend unit + e2e tests
cd backend && npm test && npm run test:e2e

# Web E2E tests (Playwright)
cd web && npm run test:e2e

# Mobile widget tests
cd mobile && flutter test
```

## Notes

- Seed script is intended for fresh setups; running it repeatedly may hit unique constraints for some sample records.
- On Windows, if npm install has EPERM lock issues, use `npm install --ignore-scripts`.


## License
[![FOSSA Status](https://app.fossa.com/api/projects/git%2Bgithub.com%2Fjigarladhava%2FOpenTicketX.svg?type=large)](https://app.fossa.com/projects/git%2Bgithub.com%2Fjigarladhava%2FOpenTicketX?ref=badge_large)