# PhysioTrack backend

This service provides the REST API for PhysioTrack. It handles authentication, session management, role-based access, and the generic record system used by patient, physiotherapist, and admin workflows.

## Tech stack

- Node.js
- Express
- MongoDB + Mongoose
- JWT-like session tokens implemented with secure random tokens and SHA-256 hashes

## Environment

Create a `.env` file from `.env.example` in the backend directory:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database-name>?retryWrites=true&w=majority
SESSION_DAYS=7
ADMIN_SETUP_KEY=replace-with-a-long-random-secret
```

### Required settings

- `MONGO_URI`: MongoDB connection string
- `CLIENT_URL`: allowed frontend origin for CORS
- `ADMIN_SETUP_KEY`: secret used to bootstrap the first admin account
- `SESSION_DAYS`: how long session tokens remain valid

## Run locally

```bash
npm install
npm run dev
```

The API starts on port `5000` by default.

## Health check

```bash
GET /api/health
```

Returns application status and whether MongoDB is connected.

## Authentication API

### Register a patient or physiotherapist

```bash
POST /api/auth/register
```

Body example:

```json
{
  "email": "patient@example.com",
  "password": "SecurePass123",
  "full_name": "Jane Patient",
  "role": "patient"
}
```

Valid roles:

- `patient`
- `physiotherapist`

Admin creation is intentionally blocked from public registration.

### Login

```bash
POST /api/auth/login
```

Request:

```json
{
  "email": "patient@example.com",
  "password": "SecurePass123"
}
```

Response includes a session token in the `session` object and the current user payload.

### Get current user

```bash
GET /api/auth/me
```

Requires `Authorization: Bearer <token>`.

### Logout

```bash
POST /api/auth/logout
```

Requires auth and removes the current session.

### Bootstrap first admin

```bash
POST /api/auth/bootstrap-admin
```

Headers:

```http
x-admin-setup-key: <ADMIN_SETUP_KEY>
```

This endpoint creates the first admin account. It is disabled after an admin exists.

### Password reset placeholder

```bash
POST /api/auth/password-reset
```

Currently returns `501 Not Implemented` because email delivery is not configured.

## Admin API

### Admin overview

```bash
GET /api/admin/overview
```

Admin-only summary endpoint returning user and appointment-related information.

### Create admin user

```bash
POST /api/admin/users
```

Admin-only endpoint for creating additional administrative accounts.

## Record API

The backend uses a generic record collection model for care-related data. All record routes require authentication.

### Supported collections

- `exercises`
- `exercise_sessions`
- `pain_logs`
- `treatment_plans`
- `therapist_patient_assignments`
- `appointments`
- `therapist_messages`
- `audit_logs`

### Base routes

```bash
GET /api/records/:collection
POST /api/records/:collection
PATCH /api/records/:collection/:id
DELETE /api/records/:collection/:id
```

### Query options

- `filters`: JSON array of filter objects with `field`, `operator`, and `value`
- `sort`: field name used for ordering
- `direction`: `asc` or `desc`
- `limit`: max number of rows to return
- `include=patients`: attach patient metadata for records that reference a patient

Supported operators:

- `eq`
- `gte`
- `lte`

### Role-based record access

- Patients can access patient-scoped collections such as `exercise_sessions` and `pain_logs`
- Physiotherapists can access assigned patient records and therapy collections
- Admins have broader access
- Access is enforced by the backend before data is returned or mutated

## Middleware and security

### `requireAuth`

Validates the bearer token, hashes it, finds the active session, and attaches the user object to the request.

### `requireRole`

Allows a route only when the authenticated user has a matching role.

## Data model summary

### User schema

- `email`
- `full_name`
- `role`: `patient`, `physiotherapist`, `admin`
- `passwordHash`
- timestamps

### Record schema

- `record_type`
- `created_by`
- `patient_id`
- `therapist_id`
- `created_at`
- flexible additional fields for each record type

## Example request flow

1. User registers or logs in.
2. Backend creates a session and returns a bearer token.
3. Frontend stores the token and sends it in future requests.
4. Protected routes validate the token before reading or writing records.

## Troubleshooting

- If the API fails to start, confirm that `MONGO_URI` is valid and reachable.
- If authentication fails, verify the `Authorization` header format: `Bearer <token>`.
- If admin setup fails, confirm that `x-admin-setup-key` matches the configured backend secret.

## Validation script

```bash
npm run check
```

This checks the backend entry files for JavaScript syntax issues.
