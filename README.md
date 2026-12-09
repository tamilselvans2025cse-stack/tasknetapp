# Tasknest

A task manager built with React, Express, MongoDB, and Supabase Auth. Supabase handles identity and sessions; MongoDB stores task data.

## Local setup

Use Node.js 18 or newer and a running MongoDB instance. Configure `backend/.env` with `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `MONGODB_URI`, `PORT` (usually `5000`), and `CLIENT_URL` (usually `http://localhost:5173`). Configure `frontend/.env` with `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and optionally `VITE_API_URL` (usually `http://localhost:5000/api`). The publishable key is intended for public clients; never use a Supabase secret or service-role key in the frontend.

Copy the provided `.env.example` files as a starting point, then enter the project URL and publishable key from Supabase. In Supabase Auth settings, enable email/password sign-in and configure the allowed site/redirect URLs for the local Vite origin and deployed frontend. If email confirmation is enabled, registration displays a confirmation message and the user can sign in after confirming.

Run the backend and frontend in separate terminals:

```powershell
cd backend
npm install
npm run dev
```

```powershell
cd frontend
npm install
npm run dev
```

## Docker

Put `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in a root `.env` file for Compose (optionally set `CLIENT_URL`), then run `docker compose up --build`. Compose starts MongoDB with the persistent `mongodb_data` volume. The frontend receives only the Supabase URL and publishable key at image build time.

## Existing MongoDB tasks

Older Tasknest installs may have `tasks.user` stored as a MongoDB ObjectId referencing the legacy `users` collection. New task ownership uses the Supabase UUID string. Existing records are left untouched and will not be associated with Supabase users until an administrator can map each old Mongo user `_id` to the correct Supabase Auth UUID.

Create a private JSON mapping file outside version control, such as `backend/owner-map.json`:

```json
{
  "<legacy MongoDB User _id>": "<matching Supabase Auth UUID>"
}
```

Back up the database first. Run the migration from `backend`; the default mode only reports counts and changes nothing:

```powershell
node scripts/migrate-task-owners.js owner-map.json
```

After checking that every legacy account is correctly mapped and the dry-run output is expected, apply the update explicitly:

```powershell
node scripts/migrate-task-owners.js owner-map.json --apply
```

The script updates only `tasks.user` for mapped legacy ObjectId owners and preserves task documents. It refuses to apply if any ObjectId-owned task has no mapping. Keep the mapping file private and remove it after the migration.

## Features

- Supabase email/password registration, email confirmation, login, session restoration, token refresh, and sign-out.
- MongoDB-backed tasks scoped by verified Supabase user UUID.
- Add, complete, filter, and delete tasks.
- Responsive React interface.
