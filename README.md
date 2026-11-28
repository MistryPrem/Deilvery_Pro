# DeliveryPro — Full-Stack Logistics & Delivery Management Platform

DeliveryPro is a production-structured monorepo for managing customers, orders, drivers, vehicles, delivery assignments, live GPS tracking, proof of delivery, and offline-first mobile operations.

## Architecture
- **Backend (`backend/`):** ASP.NET Core Web API (.NET 10), Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`, `Tests`), Entity Framework Core, SQL Server, JWT + Refresh Token rotation, RBAC, SignalR (`/hubs/tracking`, `/hubs/notifications`), Swagger.
- **Web (`web/`):** React.js + TypeScript + Vite + React Router + Redux Toolkit + Axios (with Render cold-start retry) + SignalR + Recharts.
- **Mobile (`mobile/`):** Bare React Native CLI + TypeScript (`android/` & `ios/`), React Navigation, Redux Toolkit, Keychain secure token storage, NetInfo offline queue with idempotency keys.

## Quick Start (Local)
1. Copy `.env.example` to `.env` and fill in local values.
2. **Backend:** `cd backend && dotnet test` (or `dotnet run --project DeliveryPro.API`).
3. **Web:** `cd web && npm install && npm run dev`.
4. **Mobile:** `cd mobile && npm install && npx react-native run-android`.

## Demo Credentials (Development Seed)
- **Super Admin:** `superadmin@deliverypro.dev` / `Demo@12345!`
- **Admin:** `admin@deliverypro.dev` / `Demo@12345!`
- **Dispatcher:** `dispatcher@deliverypro.dev` / `Demo@12345!`
- **Driver:** `driver@deliverypro.dev` / `Demo@12345!`

## Free-Tier Deployment
See [FREE_DEPLOYMENT_GUIDE.md](docs/deployment/FREE_DEPLOYMENT_GUIDE.md) for Cloudflare Pages, Render Free Docker, Azure SQL Free, Cloudinary Free, and GitHub Releases instructions.
