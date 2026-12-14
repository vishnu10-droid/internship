# PhysioTrack frontend

This directory contains the React + Vite user interface for PhysioTrack. It provides role-based screens for patients, physiotherapists, and administrators, with routed access driven by the authenticated user profile.

## Stack

- React 19
- Vite
- TypeScript
- React Router DOM
- Recharts for charts and analytics
- Framer Motion for UI motion
- Supabase client for auth/session helpers

## Environment

Create a `.env` file from `.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

The frontend uses this value to reach the backend API.

## Run locally

```bash
npm install
npm run dev
```

The dev server runs on `http://localhost:5173` by default.

## Production build

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Linting

```bash
npm run lint
```

## Application structure

### Core UI

- `src/App.tsx` — route definitions and role-based navigation guards
- `src/main.jsx` — application bootstrap
- `src/index.css` — global styling and layout primitives

### Pages

- `src/pages/landing` — landing page and marketing layout
- `src/pages/auth` — login, registration, onboarding, admin setup
- `src/pages/patient` — dashboard, pain tracker, exercise library, recovery reports
- `src/pages/physio` — therapist dashboard, patient adherence, plan builder, alerts
- `src/pages/admin` — admin management, analytics, logs, and platform settings
- `src/pages/monitoring` — motion tracking or monitoring related screens

### Shared features

- `src/components` — shared navigation and UI building blocks
- `src/hooks` — custom hooks such as authentication logic
- `src/services` — API clients for patient, physiotherapist, and admin data
- `src/supabase` — Supabase configuration and client helpers
- `src/assets` — static images and branding assets

## User journeys

### Patient workflow

- Sign up or log in
- Access the patient dashboard
- View exercise library and start exercise sessions
- Log pain and recovery data
- Review reports and recently completed sessions
- Message the assigned therapist

### Physiotherapist workflow

- Sign in with a physiotherapist account
- Review assigned patients and therapy analytics
- Build treatment plans
- Monitor adherence and response alerts
- Review recovery data and communicate with patients

### Admin workflow

- Create or manage admin accounts
- Review platform analytics and user activity
- Manage physiotherapists and exercise library content
- Inspect audit logs and settings pages

## API integration

The frontend reads from the backend through service modules inside `src/services` and uses the configured `VITE_API_URL` to reach `/api` endpoints.

Important patterns:

- Auth state is managed in `src/hooks/useAuth.ts`
- Role checks decide whether a user can render a page or is redirected
- Route guards protect patient, physiotherapist, and admin areas

## Development notes

- This project includes both `.tsx` and `.jsx` entry points in the source tree and may mix older and newer code patterns.
- Some screens are organized by role rather than by a single shared component library.
- If the app is updated, keep API route names and response payloads consistent with the backend contract.

## Troubleshooting

- If the API calls fail, confirm `VITE_API_URL` points to the running backend.
- If the app redirects unexpectedly, check the user role stored in the auth state.
- If the build fails, confirm all dependencies are installed and the Vite configuration is valid.
