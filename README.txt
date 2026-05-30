EDUCATTA - PROJECT README
=========================

1) Overview
-----------
Educatta is a full-stack web application with:
- Frontend: React web app for students, teachers, and admins
- Backend: Node.js + Express REST API
- Database: PostgreSQL
- Auth: JWT-based authentication + role-based access control (RBAC)

Primary user roles:
- student
- teacher
- admin


2) Tech Stack
-------------
- Frontend framework: React 18 (Create React App via react-scripts)
- Backend framework: Express 5 on Node.js
- Language: JavaScript (no TypeScript)
- Database: PostgreSQL
- DB access layer: pg (node-postgres), direct SQL queries (no ORM)
- Other notable integrations: Stripe, Nodemailer, Calendly


3) Repository Structure
-----------------------
- /backend
  - server.js (Express entry point)
  - /config (database and auth config)
  - /controllers (business logic)
  - /routes (API route wiring)
  - /middleware (auth/authorization guards)
  - /models (data-layer helpers)
  - /services (RBAC, email, Calendly, notifications)
  - /scripts (DB and admin utility scripts)
  - /uploads (uploaded files)
- /frontend
  - /src (React source)
  - /public (static assets)
  - /build (production build output)
- /educatta.sql (SQL dump/schema)


4) Prerequisites
----------------
Install these before running locally:
- Node.js 18+ (recommended)
- npm
- PostgreSQL 14+ (recommended)


5) Installation
---------------
From project root:
1. npm install
2. cd backend && npm install
3. cd ../frontend && npm install
4. cd ..


6) Environment Variables
------------------------
Create backend/.env with the values you use in your environment.

Backend core:
- PORT
- NODE_ENV
- JWT_SECRET

Database:
- DATABASE_URL (optional; if provided, used directly)
- DB_USER
- DB_HOST
- DB_DATABASE
- DB_PASSWORD
- DB_PORT
- DB_SSL
- DB_SSL_REJECT_UNAUTHORIZED

CORS / frontend URL:
- FRONTEND_URL
- CORS_ALLOWED_ORIGINS

Email / notifications:
- SMTP_HOST
- SMTP_PORT
- SMTP_SECURE
- SMTP_USER
- SMTP_PASS
- SMTP_FROM
- SUPPORT_EMAIL
- OPERATIONS_COORDINATOR_NAME

Payments:
- STRIPE_SECRET_KEY
- STRIPE_WEBHOOK_SECRET

Calendly / onboarding links:
- CALENDLY_TOKEN
- TEACHER_INTRODUCTION_URL
- TEACHER_INTERVIEW_BOOKING_URL
- TEACHER_TYPEFORM_URL
- TEACHER_PORTAL_URL

Frontend:
- REACT_APP_API_URL


7) Database Setup
-----------------
Option A (quick start with SQL file):
1. Create a PostgreSQL database (for example: educatta)
2. Import the SQL file:
   psql -U <db_user> -d <db_name> -f educatta.sql

Option B (incremental scripts in backend/scripts):
- add_rbac.sql
- add_payment_flow.sql


8) Run the App
--------------
From project root:
- Start frontend + backend together:
  npm start

Useful alternatives:
- Backend only: npm run server
- Frontend only: npm run client

Direct backend commands:
- cd backend && npm start
- cd backend && npm run dev

Direct frontend commands:
- cd frontend && npm start
- cd frontend && npm run build
- cd frontend && npm test


9) Main API Route Prefixes
--------------------------
Backend base routes (from server.js):
- /api/auth
- /api/settings
- /api/students
- /api/teachers
- /api/admin
- /api/payments
- /api/health
- /api/test


10) Utility Scripts
-------------------
Location: backend/scripts

- createAdmin.js
  Purpose: create an admin user directly in DB.
  Notes:
  - It currently uses hardcoded default admin data.
  - Change default email/password before running in any shared or production environment.
  - Run with: cd backend && node scripts/createAdmin.js

- SQL scripts:
  - add_rbac.sql
  - add_payment_flow.sql


11) Deployment Notes (Vercel)
-----------------------------
This repo includes:
- backend/vercel.json
- frontend/vercel.json

That indicates separate deployment configuration for frontend and backend.
Make sure env vars are configured in each deployment target.


12) Troubleshooting
-------------------
- API cannot connect to DB:
  - Verify DB_* vars and/or DATABASE_URL
  - Test DB credentials using psql directly
- CORS blocked:
  - Confirm FRONTEND_URL and CORS_ALLOWED_ORIGINS include your frontend origin
- Auth failures:
  - Ensure JWT_SECRET is set and consistent across app restarts
- Stripe webhook issues:
  - Confirm STRIPE_WEBHOOK_SECRET and webhook endpoint configuration


13) Security Checklist Before Production
----------------------------------------
- Replace any default/hardcoded credentials
- Use strong JWT_SECRET
- Enable DB SSL in hosted environments when required
- Restrict CORS origins to known frontend domains
- Keep secrets only in environment variables, never in source files


End of file.
