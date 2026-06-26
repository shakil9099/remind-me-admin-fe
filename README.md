# Remind Me Admin Frontend

Next.js admin panel for Remind Me.

## Requirements

- Node.js 22 or newer
- npm
- Running `remind-me-admin-be`

## Installation

```bash
cd remind-me-admin-fe
npm install
```

## Environment Variables

Create a local `.env` file:

```bash
cp .env.example .env
```

Available variables:

```env
NEXT_PUBLIC_ADMIN_API_URL=http://localhost:4001
```

How to get this value:

- For local development, use the admin backend URL: `http://localhost:4001`.
- If the admin backend runs on another host or port, replace it with that API origin.
- This value is public because it is bundled into the browser app.

## Run Locally

Start the admin backend first:

```bash
cd ../remind-me-admin-be
npm run dev
```

Then start the admin frontend:

```bash
cd ../remind-me-admin-fe
npm run dev
```

Default URL:

```text
http://localhost:3001
```

## Build and Start

```bash
npm run build
npm run start
```

Production-style local URL:

```text
http://localhost:3001
```

## Admin Login Flow

Default login:

```text
username: admin
password: Admin@123
```

On first login, the admin is forced to change the default password. Password state is stored by the backend in its configured `ADMIN_DATA_FILE`.

## Features

- Admin login
- Forced first-login password change
- Users list with pagination
- Clickable user rows
- User profile page
- Global analytics tab
- User-specific analytics
- Date range filters for analytics
- Charts for:
  - users joined
  - upcoming reminders
  - not completed tasks
  - completed tasks

## Scripts

```bash
npm run dev        # Start Next.js dev server on port 3001
npm run build      # Create production build
npm run start      # Start production build on port 3001
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript checks
```

## Validation

Before handing off changes:

```bash
npm run lint
npm run typecheck
npm run build
```

## Troubleshooting

If the UI shows an API response error:

- Confirm `remind-me-admin-be` is running.
- Confirm `NEXT_PUBLIC_ADMIN_API_URL` points to the admin backend, not the frontend.
- Confirm backend CORS `ADMIN_FE_ORIGIN` matches this frontend origin.

If analytics or users do not load:

- Confirm the admin backend can connect to MongoDB.
- Confirm `MONGODB_URI` is set in `remind-me-admin-be/.env` or exists in `../remind-me-backend/.env`.
