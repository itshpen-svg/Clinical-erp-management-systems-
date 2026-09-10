# Medium Clinic ERP

A clinic ERP scaffold: **Node.js + Express + PostgreSQL** backend, **Next.js (React)** frontend, JWT auth with role-based access control, and a nightly backup script. Full design rationale, ER diagram, and API surface are in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## What's built

- **Auth & RBAC** — login, JWT access + refresh tokens, 5 roles (admin, doctor, nurse, receptionist, accountant), enforced server-side on every route.
- **Patients** — register, search, view, update.
- **Appointments** — book, list, check-in/complete status flow.
- **Medical records** — create/list per patient (doctor/admin only).
- **Billing** — invoices with line items, payments, running balance, all inside DB transactions.
- **Audit log** — every write to patients/records/invoices is recorded.
- **Backups** — `backend/scripts/backup.sh`, ready for cron.

Not yet wired into the API (schema is there, ready to extend): inventory/pharmacy stock, reporting dashboards.

## Quickest way to run it: Docker

```bash
docker compose up --build
```

This starts PostgreSQL, the API on `:4000`, and the Next.js app on `:3000`. Then, in a separate terminal, apply the schema and create your first admin:

```bash
docker compose exec backend npm run migrate
docker compose exec backend npm run seed
```

The seed script prints the admin email/password to log in with (default `admin@clinic.local` / `ChangeMe123!` unless you set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`). **Change that password immediately after first login.**

## Running without Docker

### Backend
```bash
cd backend
cp .env.example .env      # then edit DATABASE_URL and the two JWT secrets
npm install
npm run migrate           # creates all tables
npm run seed               # creates the first admin user
npm run dev                 # http://localhost:4000
```

### Frontend
```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

Open `http://localhost:3000`, log in with the seeded admin account, and use **Auth → Register** (via `POST /api/auth/register`, admin-only) to create doctor/nurse/receptionist/accountant accounts for the rest of the team.

## Deploying

- **AWS**: RDS for PostgreSQL, ECS/Elastic Beanstalk or EC2 for the backend container, Amplify/Vercel-style hosting or another container for the Next.js frontend, S3 for backup storage.
- **Azure**: Azure Database for PostgreSQL, App Service or Container Apps for both backend and frontend, Blob Storage for backups.
- **Ethio Telecom ECS**: treat it as a plain VM/Kubernetes target — build the same Docker images from this repo and deploy them there; point `DATABASE_URL` at a managed or self-hosted PostgreSQL instance in the same environment for data residency.

In every case: put a reverse proxy (Nginx/ALB) in front for TLS termination, and set real, unique values for `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — never reuse the ones in `.env.example`.

## Project layout

```
clinic-erp/
├── docs/ARCHITECTURE.md   # design doc, ERD, API list, security & backup notes
├── backend/               # Express API
│   ├── src/config/        # DB pool, schema.sql, migration runner
│   ├── src/middleware/    # auth (JWT), RBAC, audit log, error handler
│   ├── src/controllers/   # patients, appointments, medical records, invoices
│   ├── src/routes/
│   └── scripts/backup.sh  # nightly pg_dump, cron-ready
└── frontend/               # Next.js app
    ├── app/login, app/dashboard/(patients|appointments|billing)
    ├── components/Sidebar.js
    └── lib/api.js, lib/AuthContext.js
```
