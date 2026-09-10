# Medium Clinic ERP — System Architecture & Design

## 1. Chosen stack (and why)

| Layer | Choice | Reasoning |
|---|---|---|
| Backend | **Node.js + Express.js** | Same language as the frontend (JS/TS everywhere), huge middleware ecosystem, easy to find Ethiopian dev talent, cheap to host. Django is a fine alternative if the team is stronger in Python — the data model below maps 1:1 to either. |
| Database | **PostgreSQL** | Clinic data (patients, appointments, billing) is relational and needs strong integrity (foreign keys, transactions for billing). PostgreSQL over MongoDB because you cannot afford a billing record or a prescription to be eventually-consistent or schema-less. |
| Frontend | **Next.js (React)** | Server-side rendering for fast first load on lower-bandwidth connections, file-based routing, good default for a mid-size internal system. |
| Hosting | **AWS or Ethio Telecom ECS** | AWS if you need mature managed services (RDS, S3, CloudWatch) day one. Ethio Telecom ECS if data-residency-in-Ethiopia is a requirement (common for health data) — treat it as a plain VM/K8s target and deploy the same Docker images. |
| Security | HTTPS (TLS termination at load balancer/reverse proxy), JWT (access + refresh tokens), RBAC | Standard, auditable, no vendor lock-in. |
| Backups | Nightly `pg_dump` to encrypted, versioned object storage (S3 / Azure Blob / local ECS bucket) | Simple, restorable, testable. |

## 2. Core modules

1. **Auth & Access Control** — login, JWT issuance/refresh, password reset, role management. This is the foundation every other module depends on, so it's built first.
2. **Patients** — registration, demographics, medical history summary, search.
3. **Appointments** — scheduling, doctor calendars, status (booked/checked-in/completed/cancelled/no-show).
4. **Medical Records (EMR-lite)** — visit notes, diagnosis, prescriptions, linked to a patient and an appointment.
5. **Billing & Payments** — invoices, line items, payments, outstanding balance.
6. **Inventory / Pharmacy (stretch module)** — stock levels for medicine/supplies, consumption linked to prescriptions. Scaffolded in the schema, not yet in the API — add once modules 1–5 are stable.
7. **Audit Log** — every create/update/delete on sensitive tables is recorded with who/when, required for medical-record compliance.

## 3. Roles (RBAC)

| Role | Can do |
|---|---|
| `admin` | Everything, including user management |
| `doctor` | View/edit own patients, appointments, medical records; view billing (read-only) |
| `nurse` | View patients, update vitals/notes, view appointments |
| `receptionist` | Register patients, manage appointments, view billing |
| `accountant` | Full billing/payments access, read-only patients |

Enforced two ways: a JWT carries the user's `role`; every route is wrapped in `requireRole([...])` middleware, and the DB layer never trusts the client for `role`.

## 4. Entity-relationship diagram

```mermaid
erDiagram
    USERS ||--o{ APPOINTMENTS : "doctor on"
    USERS ||--o{ AUDIT_LOGS : performs
    PATIENTS ||--o{ APPOINTMENTS : books
    PATIENTS ||--o{ MEDICAL_RECORDS : has
    PATIENTS ||--o{ INVOICES : billed
    APPOINTMENTS ||--o| MEDICAL_RECORDS : produces
    APPOINTMENTS ||--o| INVOICES : generates
    INVOICES ||--o{ INVOICE_ITEMS : contains
    INVOICES ||--o{ PAYMENTS : "paid by"

    USERS {
        uuid id PK
        string full_name
        string email UK
        string password_hash
        enum role
        boolean is_active
        timestamp created_at
    }
    PATIENTS {
        uuid id PK
        string first_name
        string last_name
        date dob
        enum gender
        string phone
        string email
        text address
        string blood_group
        string emergency_contact
        timestamp created_at
    }
    APPOINTMENTS {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        date appt_date
        time appt_time
        enum status
        text reason
        timestamp created_at
    }
    MEDICAL_RECORDS {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        uuid appointment_id FK
        date visit_date
        text diagnosis
        text prescription
        text notes
    }
    INVOICES {
        uuid id PK
        uuid patient_id FK
        uuid appointment_id FK
        decimal total_amount
        enum status
        date issued_date
        date due_date
    }
    INVOICE_ITEMS {
        uuid id PK
        uuid invoice_id FK
        string description
        int quantity
        decimal unit_price
    }
    PAYMENTS {
        uuid id PK
        uuid invoice_id FK
        decimal amount
        enum method
        timestamp paid_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        string action
        string entity
        uuid entity_id
        timestamp created_at
    }
```

## 5. API surface (v1)

```
POST   /api/auth/register        (admin only, creates staff user)
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/logout

GET    /api/patients
POST   /api/patients
GET    /api/patients/:id
PUT    /api/patients/:id
DELETE /api/patients/:id

GET    /api/appointments
POST   /api/appointments
GET    /api/appointments/:id
PUT    /api/appointments/:id
DELETE /api/appointments/:id

GET    /api/medical-records/patient/:patientId
POST   /api/medical-records

GET    /api/invoices
POST   /api/invoices
GET    /api/invoices/:id
POST   /api/invoices/:id/payments
```

All routes except `/auth/login` require `Authorization: Bearer <JWT>`.

## 6. Security checklist

- **Transport**: TLS everywhere (terminate at Nginx/ALB); redirect all HTTP → HTTPS.
- **Auth**: bcrypt-hashed passwords (never plaintext); short-lived access JWT (15 min) + longer-lived refresh JWT (7 days) stored in an httpOnly cookie.
- **RBAC**: enforced server-side on every route, not just hidden in the UI.
- **Input validation**: `express-validator` (or Django serializers) on every write endpoint.
- **Rate limiting**: `express-rate-limit` on `/auth/*` to slow brute force.
- **Secrets**: `.env`, never committed; use AWS Secrets Manager / Azure Key Vault in production.
- **Audit trail**: every mutation to `patients`, `medical_records`, `invoices` writes an `audit_logs` row.
- **Data residency**: if regulation requires patient data to stay in Ethiopia, prefer Ethio Telecom ECS or an AWS/Azure region with a local presence, and confirm with legal/compliance before choosing.

## 7. Backup strategy

- **Nightly**: `pg_dump` (custom format, compressed) via cron, uploaded to versioned object storage (S3/Azure Blob/ECS bucket) with a 30-day retention.
- **Weekly**: a restore drill into a scratch DB to confirm backups are actually restorable (untested backups are not backups).
- **Encryption**: dumps encrypted at rest (SSE on the bucket, or `gpg` before upload if extra caution is needed for health data).
- A ready-to-cron script is included at `backend/scripts/backup.sh`.

## 8. Suggested build order

1. Auth + RBAC (done in this scaffold)
2. Patients CRUD
3. Appointments CRUD
4. Medical records
5. Billing/invoices/payments
6. Audit logging middleware
7. Inventory module
8. Reporting/dashboards
