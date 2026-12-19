# FAMORA — Production Readiness Report

**Audit Date:** 2026-12-19  
**Target Stack:** Vercel (React + Vite) · Render (Spring Boot 3.4 + Docker) · Aiven MySQL 8  
**Deployment Status:** Prepared (not yet deployed — pending cloud credentials & pre-launch actions below)

---

## 1. Build & Verification Summary

| Check | Status | Details |
|---|---|---|
| Frontend Production Build (`npm run build`) | PASS | `dist/index.html` (0.99 kB), CSS (51.47 kB / 8.53 kB gzip), JS (934.95 kB / 260.13 kB gzip) |
| Backend Production Packaging (`mvn -DskipTests clean package`) | PASS | `backend/target/famora-backend-1.0.0.jar` (~63.4 MB), Java 21 |
| Spring Boot `prod` Profile | PASS | Created [application-prod.properties](./backend/src/main/resources/application-prod.properties) — zero hardcoded secrets, zero localhost URLs, no H2 |
| Aiven MySQL Environment Configuration | PASS | Uses `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, HikariCP tuned (`max=5`, `min=1`), `sslMode=REQUIRED` documented |
| Production JWT Secret Configuration | PASS | `famora.jwt.secret=${JWT_SECRET}` with no hardcoded fallback in `prod`; Render Blueprint auto-generates strong secret |
| Frontend `VITE_API_URL` Configuration | PASS | [api.js](./frontend/src/services/api.js) reads `VITE_API_URL` (falls back to `VITE_API_BASE_URL` or `/api` in dev) and exports `resolveAssetUrl()` |
| CORS for Vercel Domains | PASS | [SecurityConfig.java](./backend/src/main/java/com/famora/config/SecurityConfig.java) upgraded to `setAllowedOriginPatterns()` supporting exact + preview Vercel domains via `CORS_ALLOWED_ORIGINS` / `FRONTEND_URL` |
| Render Deployment Config | PASS | Added [backend/Dockerfile](./backend/Dockerfile), [backend/.dockerignore](./backend/.dockerignore), and [render.yaml](./render.yaml) |
| Vercel SPA Routing & Security Headers | PASS | Added [frontend/vercel.json](./frontend/vercel.json) with SPA rewrite and `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` headers |
| `.gitignore` Protection | PASS | Added root [.gitignore](./.gitignore) blocking `.env*`, certs, `node_modules`, `dist`, `target`, `data`, `uploads` |
| Database Schema & Seed Data | PASS | [database/schema.sql](./database/schema.sql) defines all 15 normalized MySQL tables, foreign keys, indexes, and idempotent global categories |
| Password Reset & Verification Token Safety | PASS | Gated `resetTokenPreview` and `verificationTokenPreview` behind `EXPOSE_DEV_TOKENS` (`false` in `prod`) in [AuthController.java](./backend/src/main/java/com/famora/controller/AuthController.java) |
| Generic Error Responses | PASS | [GlobalExceptionHandler.java](./backend/src/main/java/com/famora/exception/GlobalExceptionHandler.java) logs full exceptions server-side and returns a safe generic message to clients |

---

## 2. Security & Feature Verification Notes

- **Authentication & RBAC:** JWT stateless filter (`JwtAuthFilter`), BCrypt password hashing (`strength=12`), role-based admin checks (`ADMIN` / `MEMBER`), protected routes in React Router.
- **Family-Level Data Isolation:** Every domain endpoint resolves `familyId` from the authenticated `UserPrincipal` on the server — never trusted from client request parameters.
- **Verified Local End-to-End Flow:** Prior to production config changes, `/api/health`, `/api/auth/login` (`demo@famora.app` / `Famora@123`), and authenticated `/api/dashboard` passed through the Vite `/api` proxy.
- **Frontend Bundle Secret Scan:** No DB passwords, JWT secrets, or AI API keys exist in `frontend/dist`. *(Note: the demo credentials hint `Famora@123` is intentionally shown on the Login Page for optional demo mode; remove or hide the "Fill Demo Account" button in `LoginPage.jsx` if `SEED_DEMO=false` in production.)*

---

## 3. Remaining Issues / Action Items Before Go-Live

1. **Receipt Upload Persistence (Important):** `FileStorageService` writes uploaded receipts to local disk (`UPLOAD_DIR`). Render's free tier uses an **ephemeral filesystem**. Before production users rely on receipt uploads:
   - Attach a **Render Persistent Disk** at `/var/data/famora-uploads` (Starter+ plan), **OR**
   - Migrate receipt storage to **Cloudflare R2 / AWS S3 / Cloudinary**.
2. **SMTP Email Delivery (Important):** `EXPOSE_DEV_TOKENS=false` properly prevents password reset / email verification token leaks in production, but no SMTP provider is wired up yet. Configure an email provider (Resend, SendGrid, Brevo, or Spring Mail SMTP) to deliver live password reset and verification emails.
3. **Demo Button Visibility:** Consider hiding the "Fill Demo Account" button on [LoginPage.jsx](./frontend/src/pages/auth/LoginPage.jsx) when deploying with `SEED_DEMO=false` so real users aren't confused by a disabled demo account.
4. **Frontend Chunk Size Warning (Non-blocking):** Vite reports `dist/assets/index-*.js` is ~935 kB (260 kB gzip) due to Recharts + Framer Motion. Route-level `React.lazy()` code-splitting can optimize initial load time later.
5. **Cloud Secrets Required at Deploy Time:** Provide your real Aiven MySQL credentials (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`), Vercel domain (`FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`), and optional `AI_API_KEY` / `GOOGLE_CLIENT_ID` directly in the Render & Vercel dashboards.
