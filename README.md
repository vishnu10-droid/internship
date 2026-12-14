# PhysioTrack

PhysioTrack is a full-stack physiotherapy management platform designed for three user roles: patients, physiotherapists, and administrators. The system combines exercise tracking, pain journals, appointment management, therapist messaging, and role-based access control in a single application.

## Project overview

This repository contains:

- A Node.js + Express backend for authentication, authorization, and record management
- A React + Vite frontend for patient, physio, and admin dashboards
- MongoDB persistence through Mongoose schemas and record-based access control

The app is structured to support a clinical care workflow where patients complete exercises and log pain, physiotherapists assign plans and monitor progress, and administrators manage platform access and oversight.

## System architecture

### Backend

- Runtime: Node.js
- Framework: Express
- Database: MongoDB with Mongoose
- Auth model: session-based Bearer token authentication
- Validation: request validation in controller logic, role checks via middleware

### Frontend

- Runtime: React
- Build tool: Vite
- Language: TypeScript/JavaScript
- Routing: React Router
- Styling: custom CSS with Vite/Tailwind-compatible setup
- UI: role-specific dashboard pages for patients, physiotherapists, and admins

## Repository structure

```text
internship/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── model/
│   ├── routes/
│   ├── .env.example
│   ├── .env
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   └── README.md
├── frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.cjs
│   ├── tsconfig.json
│   └── README.md
├── README.md
└── .git/
```

## Role-based features

### Patient

- Login and registration
- Dashboard overview of activity and recovery status
- Exercise library and exercise playback session page
- Pain tracking with numeric pain log entries
- Recovery reports and progress tracking
- Appointments and therapist messaging
- Personal settings

### Physiotherapist

- Patient dashboard and therapeutic client view
- Exercise plan builder
- Adherence analytics and alerts
- Recovery reports for patients
- Messaging with assigned patients
- Appointment and assignment workflows

### Administrator

- Platform overview and admin dashboard
- User management
- Physio management
- Exercise library administration
- Audit logs and platform analytics
- System settings

## Quick start

### 1. Clone and install dependencies

```bash
git clone <repository-url>
cd internship

cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure environment variables

Create backend environment variables from the example file:

```bash
cd backend
copy .env.example .env
```

Example:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database-name>?retryWrites=true&w=majority
SESSION_DAYS=7
ADMIN_SETUP_KEY=replace-with-a-long-random-secret
```

Create frontend environment variables:

```bash
cd ../frontend
copy .env.example .env
```

Example:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Start the services

Backend:

```bash
cd backend
npm run dev
```

Frontend:

```bash
cd frontend
npm run dev
```

By default:

- Backend runs on: http://localhost:5000
- Frontend runs on: http://localhost:5173

## Backend API overview

The backend exposes a REST API under `/api`.

### Authentication endpoints

- `POST /api/auth/register` — create a patient or physiotherapist account
- `POST /api/auth/login` — sign in and receive a session token
- `GET /api/auth/me` — fetch the current authenticated user
- `POST /api/auth/logout` — terminate the current session
- `POST /api/auth/password-reset` — placeholder endpoint for email reset flow
- `POST /api/auth/bootstrap-admin` — create the first admin account using `x-admin-setup-key`

### Administration endpoints

- `GET /api/admin/overview` — admin view of users and appointment data
- `POST /api/admin/users` — create administrator accounts

### Record endpoints

- `GET /api/records/:collection`
- `POST /api/records/:collection`
- `PATCH /api/records/:collection/:id`
- `DELETE /api/records/:collection/:id`

Supported collections:

- `exercises`
- `exercise_sessions`
- `pain_logs`
- `treatment_plans`
- `therapist_patient_assignments`
- `appointments`
- `therapist_messages`
- `audit_logs`

### Access model

The backend enforces access by user role:

- Patients can read and write patient-specific records
- Physiotherapists can access assigned patient records and therapy collections
- Admins can view or manage platform data
- Requests must include a Bearer token in the `Authorization` header

## Authentication and authorization design

The backend issues session tokens using a secure hash of a random token stored in MongoDB. Session validity is checked through middleware before protected routes are allowed.

Key middleware:

- `requireAuth` — validates Bearer token and loads user/session
- `requireRole` — restricts requests to allowed roles

The user schema includes:

- `email`
- `full_name`
- `role` (`patient`, `physiotherapist`, `admin`)
- `passwordHash`

## Data model summary

### User model

The user record represents a platform account and stores role-based access metadata.

### Record model

The generic record model is used for a wide range of app data and stores:

- `record_type`
- `created_by`
- `patient_id`
- `therapist_id`
- `created_at`
- extensible custom fields through a flexible schema

The backend supports filtering, sorting, and limiting record results with operations such as equality, greater-than-or-equal, and less-than-or-equal.

## Frontend application structure

The frontend app includes pages for:

- Landing page
- Authentication (login, register, onboarding)
- Patient dashboard and exercise flow
- Physio dashboard and therapy planning
- Admin analytics and management pages
- Motion-tracking demo page

Key folders:

- `src/pages/landing` — marketing and entry screens
- `src/pages/auth` — sign-up and login flows
- `src/pages/patient` — patient-centric experiences
- `src/pages/physio` — clinical dashboard and therapy features
- `src/pages/admin` — admin management and analytics
- `src/services` — API access layer for backend calls
- `src/hooks` — reusable client-side logic
- `src/supabase` — Supabase client integration for auth helpers

## Common development workflows

### Backend validation

```bash
cd backend
npm run check
```

### Frontend build

```bash
cd frontend
npm run build
```

### Frontend lint

```bash
cd frontend
npm run lint
```

## Production notes

- Store secrets in environment variables and avoid committing `.env` files
- Use a secure MongoDB connection string in production
- Keep `ADMIN_SETUP_KEY` private and rotate it if needed
- Configure `CLIENT_URL` and `VITE_API_URL` to match the deployed frontend origin

## Contributing

1. Create a feature branch for your work.
2. Keep backend and frontend changes aligned when updating API contracts.
3. Update this documentation if new roles, endpoints, or pages are introduced.
4. Validate changes using the relevant backend/frontend scripts before merging.

## License

This project is currently configured with the package license declarations in the backend `package.json` and frontend `package.json`. Please confirm the exact project license before public distribution.
