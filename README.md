# FAMORA — Smart Family Finance & Expense Management System

> **"One Family. One Budget. Complete Financial Control."**

FAMORA is a full-stack, commercial-grade fintech SaaS application for families to track shared income & expenses, manage smart budgets, monitor savings goals, track loans & EMIs, stay ahead of bills & OTT subscriptions, generate exportable financial reports, and chat with a family-scoped AI financial assistant.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, Framer Motion, Recharts, Lucide React, React Router v7 |
| **Backend** | Java 21, Spring Boot 3.4.2, Spring Security 6, Spring Data JPA, Bean Validation |
| **Auth** | JWT (`jjwt 0.12.6`), BCrypt password hashing (cost 12), role-based access (`ADMIN`, `MEMBER`) |
| **Database** | MySQL 8+ (default) · Embedded H2 MySQL-compatibility mode (`dev` profile) |
| **API Docs** | OpenAPI 3 / Swagger UI (`springdoc-openapi`) |
| **AI Engine** | OpenAI-compatible API via secure backend proxy, with automatic **Smart Local AI Fallback** |

---

## Project Structure

```text
f - tracker/
├── backend/                     # Spring Boot 3.4.2 REST API (Java 21)
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/famora/
│       │   ├── config/          # SecurityConfig, OpenApiConfig, WebConfig, DataInitializer
│       │   ├── controller/      # Auth, Dashboard, Transactions, Family, Budgets, Savings, Loans, Bills/Subs, Reports, AI, Misc, Health
│       │   ├── dto/             # AuthDtos, FinanceDtos (with Jakarta Validation)
│       │   ├── entity/          # 15 normalized JPA entities with FKs & indexes
│       │   ├── exception/       # GlobalExceptionHandler + typed exceptions
│       │   ├── repository/      # Family-isolated Spring Data JPA repositories
│       │   ├── security/        # JwtTokenProvider, JwtAuthFilter, UserPrincipal, CustomUserDetailsService
│       │   └── service/         # Auth, Transaction, Budget, Dashboard, Report, AI, Audit, Notification, FileStorage
│       └── resources/
│           ├── application.properties
│           ├── application.properties.example
│           └── application-dev.properties
├── frontend/                    # React + Vite + Tailwind + Framer Motion + Recharts
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── components/          # AppShell (Sidebar, TopBar, Global Search, Mobile Nav), reusable UI kit
│       ├── context/             # AuthContext, ThemeContext (Dark/Light), ToastContext
│       ├── pages/               # Landing, Auth (5 pages), Onboarding (6 steps), Dashboard + all 11 finance modules
│       ├── services/            # api.js (centralized REST client with JWT header & error handling)
│       └── utils/               # INR default multi-currency formatting, dates, relative time
├── database/
│   └── schema.sql               # Complete normalized MySQL 8 schema (15 tables + default categories seed)
└── .env.example
```

---

## Quick Start

### 1. Database Setup (MySQL 8+)

Run [`database/schema.sql`](database/schema.sql) in MySQL Workbench or CLI:

```sql
SOURCE database/schema.sql;
```

Or simply ensure MySQL 8 is running — `spring.datasource.url` includes `createDatabaseIfNotExist=true` and Hibernate auto-creates/updates tables.

### 2. Backend Setup (Spring Boot)

Ensure **Java 21** is active and configure DB credentials in `backend/src/main/resources/application.properties` (or via environment variables from `.env.example`).

```bash
cd backend
mvn spring-boot:run
```

> **Quick preview without MySQL:** Run with the embedded persistent H2 dev profile (MySQL compatibility mode):
> ```bash
> mvn spring-boot:run -Dspring-boot.run.profiles=dev
> ```

- API base URL: `http://localhost:8080/api`
- Swagger / OpenAPI UI: `http://localhost:8080/swagger-ui.html`
- Health endpoint: `http://localhost:8080/api/health`

### 3. Frontend Setup (React + Vite)

```bash
cd frontend
cp .env.example .env   # optional — Vite proxies /api to localhost:8080 in dev
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Demo Account

When `famora.seed.demo=true` (enabled by default on an empty database), FAMORA seeds a realistic Indian family workspace (**Sharma Family**, INR ₹, 6 months of transactions, budgets, savings goals, home & auto loans, bills, OTT subscriptions, recurring rules, and notifications):

- **Email:** `demo@famora.app`
- **Password:** `Famora@123`
- **Role:** Family Admin (`ADMIN`)

You can also click **Create Family Account** to register a brand-new isolated family workspace and go through the guided **6-step onboarding flow**.

---

## Optional External Integrations

1. **AI Financial Assistant (Live LLM)**
   - Set `AI_API_URL`, `AI_API_KEY`, and `AI_MODEL` in the backend environment.
   - If left blank, FAMORA automatically runs its **Smart Local AI Analytics Engine** directly against your authenticated family's real database records (never exposing another family's data).
2. **Google Sign-In**
   - Set `GOOGLE_CLIENT_ID` in the backend environment to enable the OAuth integration hook.
3. **Receipt Uploads**
   - Stored securely under `UPLOAD_DIR` (default `./uploads`, max 5 MB per file) with filename sanitization.

---

## Core Security Guarantees

- **Strict Family Isolation:** Every database query derives `familyId` from the authenticated JWT's `UserPrincipal` loaded from the server database — never trusting client-supplied `familyId` or `userId`.
- **Strong Passwords & Hashing:** BCrypt (strength 12) + uppercase/lowercase/digit validation on registration and reset.
- **Role-Based Access:** Only `ADMIN` family members can promote/remove members or send/revoke invitations.
- **Stateless JWT:** Signed HMAC-SHA256 tokens with configurable expiry and Remember Me support.
