# Testing Guide

This document explains how to run automated tests across the backend, web, and mobile apps.

## Backend (NestJS + Jest)

### Prerequisites
- Node.js 20+
- PostgreSQL, Redis, and MinIO running (via Docker Compose)
- Prisma client generated

### Unit Tests

```bash
cd backend
npm test
```

Runs all service-level unit tests with mocked Prisma services.

**Coverage:** Auth, Tickets, Vendors, Contracts, Penalties, Site Visits, SLA Timer Processor, Geo Fence, Ticket Workflow.

### E2E Tests

```bash
cd backend
npm run test:e2e
```

Starts a test NestJS application and validates:
- Auth guards return 401 for protected routes
- Validation pipes reject invalid payloads

> NOTE: E2E tests use `SKIP_DB_CONNECT=true` and do not require a real database.

## Web Admin (Next.js + Playwright)

### Prerequisites
- Node.js 20+
- Backend running on `http://localhost:3000` (for full login/navigation tests)

### Install Playwright Browsers (one-time)

```bash
cd web
npx playwright install chromium
```

### Run E2E Tests

```bash
cd web
npm run test:e2e
```

Tests included:
- Login page renders with email/password fields
- Form validation shows errors for empty fields
- Unauthenticated users are redirected from `/dashboard` to `/login`
- Successful login navigates to dashboard (requires backend)
- Navigation between sidebar menus works (requires backend)

### Run with UI mode (for debugging)

```bash
cd web
npm run test:e2e:ui
```

## Mobile (Flutter)

### Prerequisites
- Flutter SDK 3.x
- Android emulator or device (optional for integration tests)

### Unit / Widget Tests

```bash
cd mobile
flutter test
```

Tests included:
- **LoginScreen**: renders fields, validates empty inputs, toggles password visibility
- **HomeScreen**: renders bottom navigation, switches tabs
- **TicketListScreen**: renders filter chips and ticket cards, shows priority badges

Mock `ApiClient` and `AuthService` are used to avoid real network calls.

### Integration Tests (optional)

To run on a device/emulator with the real backend:

```bash
cd mobile
flutter test integration_test/
```

(Integration test files can be added under `mobile/integration_test/`)

## Full System Test Flow

For a complete end-to-end validation with real services:

```bash
# 1. Start infrastructure
docker compose up -d postgres redis minio minio-setup

# 2. Start backend
cd backend
npx prisma db push
npm run prisma:seed
npm run start:dev

# 3. Start web (new terminal)
cd web
npm run dev -- -p 3001

# 4. Run all automated tests (new terminals)
cd backend && npm test && npm run test:e2e
cd web && npm run test:e2e
cd mobile && flutter test
```

## Adding New Tests

### Backend
- Create `test/<service-name>.service.spec.ts`
- Mock `PrismaService` and any external dependencies
- Follow existing patterns in `test/vendors.service.spec.ts`

### Web
- Create `e2e/<feature>.spec.ts`
- Use Playwright's `test` and `expect` APIs
- Keep tests independent; use `test.beforeEach` for shared setup

### Mobile
- Create `test/<screen>_test.dart`
- Mock `ApiClient` via `mocks/mock_api_client.dart` or create a new mock
- Use `SharedPreferences.setMockInitialValues({})` in `setUpAll` when testing auth flows
