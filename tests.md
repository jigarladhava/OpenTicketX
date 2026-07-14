# Terminal 1 — infrastructure
docker compose up -d postgres redis minio minio-setup

# Terminal 2 — backend
cd backend
npx prisma db push
npm run prisma:seed
npm run start:dev

# Terminal 3 — web dev server (Playwright will auto-start this, or run manually)
cd web
npm run dev -- -p 3001

# Then run tests in new terminals
cd backend && npm test && npm run test:e2e
cd web && npm run test:e2e
cd mobile && flutter test