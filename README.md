# Sourceline Limited Website

This is the official website for **Sourceline Limited**, a registered land surveying and geoinformatics firm in Nigeria.

## Project Overview

The website is a full-stack application designed to:
- Showcase Sourceline's services and portfolio.
- Provide a platform for clients to verify the company's legitimacy (SURCON, CAC).
- Allow clients to request quotes and contact the firm.
- Manage content (projects, services, blog) via an Admin Dashboard.

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** PostgreSQL (Supabase, via the Supavisor pooler)
- **Authentication:** JWT (bcrypt-hashed credentials in the `users` table)

## Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)
- A Supabase project (for the database)

## Setup Instructions

### 1. Clone the repository

```bash
git clone <repository-url>
cd sourceline
```

### 2. Client Setup

Navigate to the client directory and install dependencies:

```bash
cd client
npm install
```

Create a `.env` file in `client/` based on `.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Server Setup

Navigate to the server directory and install dependencies:

```bash
cd ../server
npm install
```

Create a `.env` file in `server/` based on `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres
JWT_SECRET=<long-random-string>
RESEND_API_KEY=<resend-api-key>
RESEND_FROM_EMAIL=onboarding@resend.dev
BOSS_EMAIL=<boss-email>
CLIENT_URL=http://localhost:5173
```

> In production, always set `JWT_SECRET`. Without it the server falls back to a
> random per-boot secret and admin sessions will not survive restarts.

### 4. Database Setup

Tables are created automatically when the server starts. For a manual setup or
seed data, use the scripts in `server/scripts/` (e.g. `setup_db.js`, `seed.js`).

To create the first admin on a fresh database, temporarily set
`SEED_DEFAULT_ADMIN=true` (with `SEED_ADMIN_USERNAME` / `SEED_ADMIN_PASSWORD`),
start the server once, then remove the variables.

## Running the Application

### Development Mode

You need to run both the client and server terminals.

**Terminal 1 (Server):**
```bash
cd server
npm run dev
```

**Terminal 2 (Client):**
```bash
cd client
npm run dev
```

The client will be available at `http://localhost:5173` and the server at `http://localhost:5000`.

### Production Build

1. Build the client:
   ```bash
   cd client
   npm run build
   ```

2. Serve the built files using the server (ensure server is configured to serve static files) or deploy client to Vercel/Netlify and server to Render/Heroku.

## API Endpoints

### Public
- `GET /api/projects` - List all projects
- `GET /api/projects/:id` - Single project
- `GET /api/blog` - List blog posts
- `GET /api/team` - List team members
- `POST /api/contact` - Submit contact form (honeypot-protected)
- `POST /api/newsletter/subscribe` - Subscribe to newsletter
- `POST /api/newsletter/unsubscribe` - Unsubscribe
- `POST /api/field-transfer/upload` - Stage a CSV for a field data collector (size-capped, 1h TTL)

### Protected (Admin, Bearer JWT)
- `POST /api/auth/login` - Admin login
- `GET/POST/PUT/DELETE /api/projects` - Project CRUD (with image upload)
- `GET/POST/PUT/DELETE /api/blog` - Blog CRUD
- `GET/DELETE /api/contact`, `PUT /api/contact/:id/status` - Lead inbox + status
- `GET/DELETE /api/newsletter` - Subscriber management
- `GET/POST /api/daily-reports` - Daily field reports (cron email at 17:10 Mon-Fri)

## Deployment

The project is configured for deployment.
- **Frontend:** Can be deployed to Vercel (see `vercel.json` in root).
- **Backend:** Can be deployed to Render, Railway, or Heroku.
- **Database:** Managed by Supabase.

## License

Private. Sourceline Limited.
