# SOP Management System — Backend

Express API for departmental Standard Operating Procedures: accounts, departments, SOP documents, and a three-role approval cycle.

## Overview

This service stores users, departments, SOPs, and approval records in MongoDB. The React client is a separate repository: [sop-frontend](https://github.com/mohammadsaqib2064/sop-frontend).

Clients authenticate with a JWT issued at login. Most SOP and user routes require that token. Role checks (`admin`, `gm`, `boss1`, `boss2`, `worker`) sit in `src/middleware/roles.js`.

## Problem

SOP drafts need a single source of truth: who wrote them, which department they belong to, whether they are pending / active / rejected, and whether GM, Boss 1, and Boss 2 have each signed off. This API is that source of truth.

## Responsibilities

Implemented in this repo:

- Register users (pending until an admin approves)
- Login and JWT issuance
- Admin user list, approval, role change, and delete
- Department list and admin create
- SOP CRUD with role-based listing
- Auto-generated SOP numbers (`{first three letters of department}-{nnn}`)
- Approval votes from `gm`, `boss1`, and `boss2`; one rejection fails the SOP; three approvals activate it
- Content edits on an SOP clear existing votes and set status back to `pending`
- `GET /health` for process liveness

Not implemented here: email, file uploads, password reset, refresh tokens, or a seed script. There is no default admin or demo password in this codebase.

## Tech stack

- Node.js
- Express 4
- MongoDB via Mongoose 7
- JSON Web Tokens (`jsonwebtoken`)
- bcryptjs
- cors, dotenv

## Architecture

```
server.js
  → connectDB (MongoDB URI from env)
  → CORS (CLIENT_URL plus localhost Vite ports)
  → /api/auth, /api/users, /api/departments, /api/sops, /api/approvals
  → /health
```

Controllers live under `src/controllers`. Mongoose models: `User`, `Department`, `SOP`, `Approval`.

## Project structure

```
server.js
src/
  config/db.js
  middleware/auth.js      Bearer JWT
  middleware/roles.js     checkRole(...roles)
  models/
  controllers/
  routes/
```

## API overview

Base path for JSON routes is `/api`. Unless noted, send `Authorization: Bearer <token>`.

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create user (`isApproved: false`). Body: `name`, `password`, optional `role`, `department` (required when `role` is `worker`) |
| POST | `/api/auth/login` | Public | Returns JWT and user. Rejects unapproved accounts |
| GET | `/api/users` | Admin | List users (no password hashes) |
| PATCH | `/api/users/:id/approve` | Admin | Set `isApproved` true |
| PATCH | `/api/users/:id/role` | Admin | Set role to `admin` \| `gm` \| `boss1` \| `boss2` \| `worker` |
| DELETE | `/api/users/:id` | Admin | Delete user (cannot delete self) |
| GET | `/api/departments` | None | List departments |
| POST | `/api/departments` | Admin | Create department (`name`, `icon`) |
| GET | `/api/sops` | Authenticated | List SOPs. Workers: `status=active` and own department. Optional query: `status`, `department` |
| GET | `/api/sops/:id` | Authenticated | One SOP; workers cannot read non-active or other-department SOPs |
| POST | `/api/sops` | Admin | Create SOP (`title`, `description`, `departmentId`, `steps`); status starts `pending` |
| PATCH | `/api/sops/:id` | Admin | Update fields. Any content change resets approvals and status to `pending` |
| DELETE | `/api/sops/:id` | Admin | Delete SOP and its approvals |
| POST | `/api/approvals/:sopId` | `gm`, `boss1`, `boss2` | Vote `approved` or `rejected` with optional `comment` |
| GET | `/api/approvals/:sopId` | Authenticated | List votes for an SOP |
| GET | `/health` | Public | `{ success, message, timestamp }` |

JSON bodies and errors use `{ success, message?, data? }`.

## Auth / authz

- Login compares the password with bcrypt and signs a JWT (`id` claim) with `JWT_SECRET`, expiry **30 days**.
- `auth` middleware loads the user without the password field.
- Register is public; the account cannot log in until an admin approves it.
- `GET /api/departments` is currently unauthenticated.

## Database

MongoDB. Connection string: `MONGO_URI`. Collections follow the Mongoose models (`users`, `departments`, `sops`, `approvals`). User `name` is unique. Approval uniqueness is `{ sopId, role }`.

## Environment variables

Copy `.env.example` to `.env`. Never put real secrets in `.env.example` or in git.

| Variable | Purpose | Example |
| --- | --- | --- |
| `PORT` | Listen port | `5000` |
| `NODE_ENV` | Optional; not required by the process | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/sop-web-application-db` |
| `JWT_SECRET` | Signing key for access tokens | long random string |
| `CLIENT_URL` | Allowed browser origin for CORS | `http://localhost:5173` |

CORS also allows `http://localhost:5173`, `http://localhost:5174`, and any `http://localhost:<port>`. Requests with no `Origin` header are allowed (curl, server-side).

## Local development

```bash
cp .env.example .env
# set MONGO_URI and JWT_SECRET
npm install
npm run dev
```

| Script | Command |
| --- | --- |
| `npm start` | `node server.js` |
| `npm run dev` | `nodemon server.js` |

There is no lint or test script in `package.json`.

## Deployment

The process binds `process.env.PORT || 5000`, which fits a typical Node host (for example Render). Set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` (the deployed frontend origin) on the host. No production API URL is stored in this repository.

## Frontend

- Repository: https://github.com/mohammadsaqib2064/sop-frontend
- Local origin expected by CORS: `http://localhost:5173`
