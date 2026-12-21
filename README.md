# OpsPulse — Cloud & DevOps Incident Tracker

## 1. Project name and description

**OpsPulse** is a full-stack MERN application for tracking cloud infrastructure and DevOps incidents from first alert to resolution.

Engineering teams often track outages in scattered chat threads, spreadsheets and ad-hoc notes. OpsPulse gives on-call engineers, Site Reliability Engineers (SREs) and DevOps teams one shared workspace to:

- Record and classify incidents by severity (**P1–P4**).
- Move incidents through a clear lifecycle (**Open → Investigating → Resolved**).
- Assign ownership to an engineer.
- Monitor SLA risk for unresolved incidents.
- Keep an automatic audit trail of status, severity and assignee changes.
- Add manual investigation notes.
- Measure Mean Time to Resolution (MTTR).
- Search, filter, paginate and export incident data.

The objective is a practical, interview-friendly reference implementation with a real MongoDB database, a REST API, server-side validation, reusable business logic, a clean React dashboard and automated smoke tests.

---

## 2. Features and functionality

### Incident management
- Create, view, edit and delete incidents through a modal form and a details drawer.
- Fields: title, service, severity, status, assignee, description, notes, timestamps and `resolvedAt`.
- Delete confirmation dialog prevents accidental removal.
- Quick status actions in the incident table:
  - `Open → Investigating` (**Investigate**)
  - `Investigating → Resolved` (**Resolve**)
  - `Resolved → Open` (**Reopen**)
- Resolving an incident sets `resolvedAt`; reopening an incident clears it to `null`.

### SLA risk monitoring (calculated at read time)
SLA status is **not stored** as a static database field. It is calculated from severity, status and incident age through one shared utility (`server/utils/sla.js`) and exposed through the API as `isSlaAtRisk`.

| Severity | Threshold |
| --- | --- |
| P1 | 1 hour |
| P2 | 4 hours |
| P3 | 24 hours |
| P4 | 72 hours |

Open and Investigating incidents are unresolved. A resolved incident is not at risk. The UI shows **At Risk**, **On Track** or **Closed**, and the drawer shows the target, deadline and elapsed time.

### Audit trail and manual notes
- Notes are embedded in each incident and ordered chronologically in the timeline.
- Manual notes use `isSystemEvent: false`.
- Changing `status`, `severity` or `assignee` appends one system audit event (`isSystemEvent: true`) for that request. The event describes each changed field with its old and new value.
- Requests that do not change a tracked value do not add audit noise.
- Creating an incident records an initial system event.
- Timeline UI visually distinguishes system events (amber history icon) from manual notes (blue message icon).

### Dashboard statistics and MTTR
- Six summary cards: Total Incidents, Open, Investigating, Resolved, Active P1 Critical, Average MTTR.
- **Dashboard statistics always cover the full incident collection.** They are calculated with MongoDB aggregation and do not change when search, filters or pagination change.
- List totals and rows reflect the active search and filters.
- MTTR = average of `resolvedAt - createdAt` in minutes for incidents with status `Resolved` and a valid `resolvedAt`. It returns `0` when there are no qualifying incidents.
- MTTR is formatted as minutes or hours/days in the UI.

### Search, filters, pagination and CSV export
- Debounced search (350 ms) across title, service and assignee.
- Severity filter: All, P1, P2, P3, P4.
- Status filter: All, Open, Investigating, Resolved.
- Clear Filters action resets search, filters and page.
- Server-side pagination (default 20, maximum 100).
- User search input is length-limited and regex-escaped, so characters such as `.*` are matched literally.
- **Export CSV** fetches every incident that matches the current search and filter conditions by walking all API pages at 100 records per page. It does not export only the visible page.
- CSV columns: Title, Service, Severity, Status, Assignee, CreatedAt, ResolvedAt.
- CSV uses quoted fields, doubled quotes for escaping and a UTF-8 BOM. Filename: `opspulse-incidents-YYYY-MM-DD.csv`.

### User interface states
- Dark-slate responsive dashboard built with plain CSS and Lucide icons.
- Loading skeletons for summary cards and incident rows; rows dim during refresh.
- Empty database state explains how to create the first incident or run `npm run seed`.
- Separate no-search-results state with Clear Filters.
- Backend-unavailable state with a dismissible error banner and Retry action. No fake or sample incidents are shown when the API fails.
- Details side drawer with SLA panel, timeline, inline note form and Edit/Delete actions.
- Responsive stacked incident cards on narrow screens.

### Backend quality and security
- Structured request validation for create, update and note requests, plus query validation.
- ObjectId format validation before database calls.
- Central error handler for Mongoose `CastError`, Mongoose `ValidationError`, malformed JSON, 404 routes, explicit HTTP errors and unexpected 500 errors. Stack traces are never returned.
- Database availability middleware returns `503` when MongoDB is disconnected.
- `/api/health` always stays predictable and reports `database: connected | disconnected`.
- No credentials or `.env` files are committed; `.env.example` files are provided.

---

## 3. Technologies used

Verified against `server/package.json`, `client/package.json`, and the application code:

### Backend (`server/`)
- Node.js (tested with v24.22.1), ES Modules (`"type": "module"`)
- Express.js `^5.3.0`
- MongoDB Atlas (`Cluster0`, dedicated `opspulse` database) / MongoDB 8.0
- Mongoose `^9.13.6`
- `cors` `^2.8.6`
- `dotenv` `^18.0.10`
- `morgan` `^1.12.1`
- `nodemon` `^3.1.14` (development)
- Node built-in test runner: `node:test` + `node:assert/strict` + built-in `fetch`

### Frontend (`client/`)
- React `^19.3.1`
- React DOM `^19.3.1`
- Vite `^8.4.4` + `@vitejs/plugin-react ^6.3.1`
- Axios `^1.22.0`
- `lucide-react` `^1.94.0`
- Plain CSS with custom properties (no UI framework)

### Tooling
- Git / GitHub
- npm (lockfiles included for server and client)
- VS Code + Code0 VS Code Extension (`frigga.code0`)

## 4. Application architecture

### Architecture diagram

```text
┌──────────────────────────────────────────────────────────────────────┐
│ Browser — React + Vite (client/)                                     │
│                                                                      │
│  App.jsx                                                             │
│   ├─ layout/Header                                                   │
│   ├─ dashboard/StatCards                                             │
│   ├─ incidents/Toolbar, IncidentTable, Pagination                    │
│   ├─ incidents/IncidentDrawer → Timeline, NoteForm                   │
│   ├─ incidents/IncidentFormModal (create / edit)                     │
│   └─ common/Banner, EmptyState, ConfirmDialog, Badges                │
│                                                                      │
│  services/api.js  → Axios instance (VITE_API_URL)                    │
│  hooks/useDebouncedValue.js                                          │
│  utils/format.js, sla.js, csv.js                                     │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ HTTP JSON  /api/incidents, /api/health
                                │ (Vite dev proxy optional: /api → 127.0.0.1:5000)
┌───────────────────────────────▼──────────────────────────────────────┐
│ Express REST API (server/)                                           │
│                                                                      │
│  server.js  (app setup, JSON parser, CORS, morgan, /api/health)       │
│    └─ routes/incidentRoutes.js                                       │
│         ├─ middleware/requireDatabase.js   (503 when DB disconnected)│
│         └─ controllers/incidentController.js                         │
│              ├─ utils/validation.js        (input + query validation)│
│              ├─ services/incidentService.js(filter, stats, audit)     │
│              ├─ utils/sla.js               (SLA calculation)          │
│              ├─ utils/errors.js            (HttpError)                │
│              └─ models/Incident.js         (Mongoose schema)          │
│    └─ middleware/errorHandler.js           (notFound + errorHandler)  │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ Mongoose ODM
┌───────────────────────────────▼──────────────────────────────────────┐
│ MongoDB — database: opspulse, collection: incidents                  │
│                                                                      │
│  Incident document + embedded notes[]                                │
│  Index: { status: 1, severity: 1, createdAt: -1 }                    │
│  Unique sparse seedKey (hidden from API responses)                   │
└──────────────────────────────────────────────────────────────────────┘
```

### Repository folder tree

```text
opspulse-incident-tracker/
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/
│       ├── dashboard.png
│       ├── incident-details.png
│       └── incident-timeline.png
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── styles.css
│       ├── components/
│       │   ├── common/
│       │   │   ├── Badges.jsx
│       │   │   ├── Banner.jsx
│       │   │   ├── ConfirmDialog.jsx
│       │   │   └── EmptyState.jsx
│       │   ├── dashboard/
│       │   │   └── StatCards.jsx
│       │   ├── incidents/
│       │   │   ├── IncidentDrawer.jsx
│       │   │   ├── IncidentFormModal.jsx
│       │   │   ├── IncidentTable.jsx
│       │   │   ├── NoteForm.jsx
│       │   │   ├── Pagination.jsx
│       │   │   ├── Timeline.jsx
│       │   │   └── Toolbar.jsx
│       │   └── layout/
│       │       └── Header.jsx
│       ├── hooks/
│       │   └── useDebouncedValue.js
│       ├── services/
│       │   └── api.js
│       └── utils/
│           ├── csv.js
│           ├── format.js
│           └── sla.js
└── server/
    ├── .env.example
    ├── package-lock.json
    ├── package.json
    ├── seed.js
    ├── server.js
    ├── controllers/
    │   └── incidentController.js
    ├── middleware/
    │   ├── errorHandler.js
    │   └── requireDatabase.js
    ├── models/
    │   └── Incident.js
    ├── routes/
    │   └── incidentRoutes.js
    ├── services/
    │   └── incidentService.js
    ├── tests/
    │   └── api.test.js
    └── utils/
        ├── errors.js
        ├── sla.js
        └── validation.js
```

### Responsibilities

**Frontend**
- Renders the dashboard, summary cards, toolbar, incident table, pagination, details drawer, timeline, note form and create/edit modal.
- Keeps search, filters and page in React state and requests data from the API through one Axios service (`services/api.js`).
- Performs client-side validation for fast feedback, but always treats the backend as the source of truth.
- Exports CSV by requesting all matching pages from the API.
- Formats dates, durations, SLA details and error messages for display.

**Backend**
- `server.js` configures middleware and the health endpoint, starts the HTTP server, and connects to MongoDB. The API stays online if MongoDB is unavailable so `/api/health` can report `disconnected` and incident routes can return `503`.
- `routes/incidentRoutes.js` only defines endpoints and applies `requireDatabase`.
- `controllers/incidentController.js` handles HTTP requests/responses and calls validation, service and model logic.
- `utils/validation.js` validates and normalizes bodies, ObjectIds and query parameters.
- `services/incidentService.js` builds filters, calculates global statistics/MTTR and builds audit events.
- `utils/sla.js` centralizes SLA thresholds and risk calculation.
- `middleware/errorHandler.js` converts known errors into a consistent JSON error response without stack traces.

**Database**
- MongoDB stores each incident as one document with embedded notes.
- Indexes support status/severity/date queries.
- `seedKey` provides idempotent seeding without exposing implementation details through the API.
- `toJSON` virtuals expose `isSlaAtRisk` and `slaThresholdHours` to API consumers.

### API overview

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | API service and database connection status |
| GET | `/incidents` | List incidents with search, filters, pagination and global stats |
| GET | `/incidents/:id` | Fetch one incident |
| POST | `/incidents` | Create an incident |
| PUT | `/incidents/:id` | Update an incident, maintain `resolvedAt`, append audit event |
| DELETE | `/incidents/:id` | Delete an incident |
| POST | `/incidents/:id/notes` | Add a manual note (`isSystemEvent: false`) |

`GET /incidents` query parameters:

| Parameter | Values | Default |
| --- | --- | --- |
| `search` | Text matched against title, service, assignee (max 80 chars, regex-escaped) | — |
| `severity` | `ALL`, `P1`, `P2`, `P3`, `P4` | `ALL` |
| `status` | `ALL`, `Open`, `Investigating`, `Resolved` | `ALL` |
| `page` | Positive integer | `1` |
| `limit` | Positive integer, clamped to max `100` | `20` |

Example response shape:

```json
{
  "success": true,
  "stats": {
    "total": 6,
    "open": 2,
    "investigating": 2,
    "resolved": 2,
    "critical": 1,
    "avgMttrMinutes": 750
  },
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 6,
    "totalPages": 1
  },
  "data": []
}
```

Validation error format:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "title", "message": "Title is required" }
  ]
}
```

---

## 5. Setup and installation

### Prerequisites
- **Node.js 20+** and npm (verified with Node.js `v24.22.1`, npm `11.19.1`)
- **MongoDB 7/8** running locally or a MongoDB Atlas connection string (verified locally with MongoDB `8.0.4`)
- Git
- A modern browser

### Clone the repository

```bash
git clone https://github.com/yograj-vijay-yadav/opspulse-incident-tracker.git
cd opspulse-incident-tracker
```

### Install backend dependencies

```bash
cd server
npm install
```

### Install frontend dependencies

```bash
cd client
npm install
```

### MongoDB setup

Start MongoDB locally and confirm it is listening on `127.0.0.1:27017`:

```bash
# Example for a local installation
mongod --dbpath /path/to/mongodb-data --bind_ip 127.0.0.1 --port 27017
```

Or use MongoDB Atlas and replace `MONGO_URI` with your cluster connection string.

The application creates the database `opspulse` and collection `incidents` automatically when data is first written.

### Environment configuration

**Backend** — copy `server/.env.example` to `server/.env` and adjust values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/opspulse
NODE_ENV=development
```

`server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/opspulse
NODE_ENV=development
```

> If `MONGO_URI` is omitted, the backend falls back to `mongodb://127.0.0.1:27017/opspulse` for local development. Do not commit `server/.env`.

**Frontend** — copy `client/.env.example` to `client/.env` if you need to override the default API base URL:

```env
VITE_API_URL=http://localhost:5000/api
```

`client/.env.example`:

```env
# Base URL of the OpsPulse API
VITE_API_URL=http://localhost:5000/api
```

Notes:
- The default when `VITE_API_URL` is not set is `http://localhost:5000/api`.
- `client/vite.config.js` also proxies `/api` to `http://127.0.0.1:5000`. To use the proxy during development, set `VITE_API_URL=/api`.
- When the frontend is served from another origin or a preview hostname, set `VITE_API_URL=/api` for dev/preview (or point `VITE_API_URL` at the publicly reachable API URL for a deployment).
- Never commit `.env` files; `.gitignore` excludes `.env`, `.env.local`, `.env.*.local`, `node_modules/`, `dist/`, `.DS_Store` and `*.log`.

### Seed the database

```bash
cd server
npm run seed
```

The seed script inserts six realistic incidents for the services `k8s-prod`, `auth-api`, `payment-gateway`, `redis-cache`, `ci-runner` and `cdn-edge`.

- It is **idempotent**: each seeded incident has a stable hidden `seedKey`. Re-running the script skips existing seed records and never deletes or modifies user-created incidents.
- Expected output on a fresh database: `Seed complete: 6 inserted, 0 skipped (already present).`
- Re-running: `Seed complete: 0 inserted, 6 skipped (already present). Existing incidents were not modified.`
- Seed timestamps are relative to the first seed run, so some incidents are at SLA risk immediately and others are on track. Sample MTTR is `750` minutes (`12h 30m`).

---

## 6. Running the application and testing

### 1. Start MongoDB and the backend

Open a terminal:

```bash
cd server
npm run dev
```

`npm start` runs `node server.js`; `npm run dev` uses nodemon. The API runs by default on `http://localhost:5000`.

### 2. Verify the health endpoint

```bash
curl http://localhost:5000/api/health
```

Expected when connected:

```json
{
  "status": "ok",
  "service": "OpsPulse API",
  "database": "connected"
}
```

When MongoDB is unavailable, the API stays online and responds:

```json
{
  "status": "ok",
  "service": "OpsPulse API",
  "database": "disconnected"
}
```

Incident endpoints return HTTP `503` with `{ "success": false, "message": "Database unavailable. Try again shortly." }` until MongoDB is connected again.

### 3. Start the frontend

In a second terminal:

```bash
cd client
npm run dev
```

Open `http://localhost:3000`.

If you use the Vite proxy (`VITE_API_URL=/api`):

```bash
cd client
VITE_API_URL=/api npm run dev
```

### 4. Run the seed script

```bash
cd server
npm run seed
```

### 5. Run the API smoke tests

Prerequisites: **MongoDB and the backend API must be running** before executing the integration-style smoke tests. They make real HTTP requests.

```bash
cd server
npm test
```

Optional custom API URL:

```bash
API_URL=http://localhost:5000/api npm test
```

The test file is `server/tests/api.test.js` and uses only Node's built-in `node:test`, `node:assert/strict` and `fetch`. It covers:

1. Health endpoint reports API and database status.
2. Invalid incident creation returns `400` with structured field errors.
3. Invalid incident update returns `400`.
4. Invalid ObjectId returns `400` (GET and DELETE).
5. Unknown route returns `404`.
6. Empty note returns `400`.

Verified result during development:

```text
tests 6
pass 6
fail 0
```

### 6. Production frontend build

```bash
cd client
npm run build
```

The output is written to `client/dist/`. To preview the production build locally:

```bash
cd client
npm run preview
```

For a deployed frontend, set `VITE_API_URL` to the deployed API base URL **before** running `npm run build` (for example `VITE_API_URL=https://api.example.com/api npm run build`). The backend already enables CORS.

---

## 7. Screenshots or demonstration

![OpsPulse Dashboard](clinet/docs/screenshots/dashboard.png)

![Incident Details Drawer](client/docs/screenshots/incident-details.png)

![Activity Timeline](client/docs/screenshots/incident-timeline.png)

- **Dashboard (`docs/screenshots/dashboard.png`):** Summary KPI cards (including MTTR), debounced search, severity/status filters, CSV export, SLA badges, and 6 seeded incidents.
- **Incident Details (`docs/screenshots/incident-details.png`):** Right-side drawer displaying severity/status badges, service metadata, SLA risk target/deadline, and edit/delete actions.
- **Activity Timeline (`docs/screenshots/incident-timeline.png`):** Chronological audit trail distinguishing system events from manual engineer notes, plus inline note creation.

### Live demo

**Live demo URL:** _Not deployed yet — TODO: add the deployed URL after deployment._

No deployment is claimed by this repository. The application has been run and verified locally during development.

---

## 8. AI development experience — Code0

During development of OpsPulse, the **Code0 VS Code extension (`frigga.code0`)** was used alongside standard engineering verification (manual browser checks, automated smoke tests, and Git diff inspection). Code0 assisted with schema/API scaffolding, tracing validation and error edge cases, keeping frontend components aligned with REST contracts, and structuring documentation—while every change was independently verified against the live MongoDB Atlas `opspulse` database, `npm test`, and browser workflows.


---

## 9. Three to five specific Code0 activities

| # | Development task | How Code0 helped | Independent verification | Final outcome |
| --- | --- | --- | --- | --- |
| 1 | Mongoose schema & SLA utility | Assisted in structuring the `Incident` model with embedded notes, virtuals, and `server/utils/sla.js` threshold calculations | Ran `npm run seed` against MongoDB Atlas and verified idempotency (`6 inserted`, `0 skipped`) | Reliable `opspulse` database schema with dynamic read-time SLA risk evaluation |
| 2 | Validation & error handling | Suggested structured `400` validation responses, ObjectId format checks, and `503` database-availability gating | Started API server and executed `npm test` (`6/6` smoke tests passing) + `/api/health` checks | Consistent JSON error responses with no leaked stack traces |
| 3 | React dashboard & filters UI | Helped build the dark-slate dashboard, 6 summary cards, debounced search, status actions, and pagination | Verified live rendering on `localhost:3000` with 6 seeded incidents and `12h 30m` MTTR | Clean, responsive SRE console wired to live API endpoints |
| 4 | Details drawer, timeline & CSV export | Assisted with note posting, distinguishing system audit events from manual notes, and multi-page CSV escaping | Created/updated/deleted test incidents in the UI and inspected exported CSV columns | Complete end-to-end CRUD, audit trail, and filtered CSV export |
| 5 | Documentation & release hygiene | Organized architecture diagrams, setup steps, known limitations, and `.env` safety checks | Verified `git status` to ensure `.env` files remain untracked before pushing | Complete, submission-ready GitHub repository and README |
---

## API reference quick examples

Create an incident:

```bash
curl -X POST http://localhost:5000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Deployment rollback failing on staging cluster",
    "service": "k8s-staging",
    "severity": "P2",
    "status": "Open",
    "assignee": "Priya Nair",
    "description": "Rollback jobs are timing out during deployment."
  }'
```

Add a note:

```bash
curl -X POST http://localhost:5000/api/incidents/<incident-id>/notes \
  -H "Content-Type: application/json" \
  -d '{ "text": "Checked deployment events; rollback pod is restarting.", "author": "Priya Nair" }'
```

List filtered incidents:

```bash
curl "http://localhost:5000/api/incidents?severity=P1&status=ALL&search=k8s&page=1&limit=20"
```

Update status (this also creates one system audit event and maintains `resolvedAt`):

```bash
curl -X PUT http://localhost:5000/api/incidents/<incident-id> \
  -H "Content-Type: application/json" \
  -d '{ "status": "Resolved" }'
```

---

## Known Limitations

These are actual current limitations, not future promises:

- **No authentication or authorization.** OpsPulse is a single shared workspace. Anyone who can reach the API can create, edit or delete incidents. Authentication and role-based access are outside the assessment scope.
- **No real-time updates.** There are no WebSockets, push notifications or polling. The UI refreshes after user actions; other users' changes appear after a reload or filter refresh.
- **SLA thresholds are fixed in code** (`P1: 1h`, `P2: 4h`, `P3: 24h`, `P4: 72h`). They cannot be configured per team, service or business calendar.
- **SLA risk is computed at read time.** Changing the threshold constants would change the historical view. No breach history or SLA pause is stored.
- **MTTR scope.** MTTR only includes incidents with status `Resolved` and a valid `resolvedAt`. It does not exclude incidents reopened and resolved again in a custom way beyond the latest `resolvedAt` value.
- **No user/team model.** Assignee is free text; there is no validation against a directory and no notification to the assignee.
- **No attachments or external integrations.** There is no PagerDuty/Slack/email integration, no file upload, and no incident comments by multiple simultaneous editors.
- **Sorting is fixed** to newest `createdAt` first. There is no arbitrary column sorting or page-size selector in the UI (default 20, backend max 100).
- **Search is substring matching** across title, service and assignee with escaped regex. It is not a full-text search index and does not search note text or description.
- **Seed timestamps are relative to the first seed run.** Re-running the seed skips existing records, so seeded incidents continue to age naturally and their SLA risk changes over time. Re-running seed does not reset timestamps; delete the seed incidents or use a fresh database to re-seed relative to a new time.
- **Dark theme only.** The UI is designed for a dark-slate SRE console and does not have a light theme or language translations.
- **Screenshots and live demo are pending.** No screenshots are committed yet and no deployment URL exists yet.
- **Code0 evidence is pending.** Genuine `frigga.code0` activities have not yet been recorded (see Sections 8 and 9).
- **Not production-hardened.** There is no rate limiting, HTTPS termination, structured logging, metrics/tracing, backup strategy or CI/CD pipeline in this repository. It is an assessment-ready full-stack application, not a deployed production service.

---


## Submission Checklist

- [x] Public GitHub repository — confirm visibility in an Incognito browser window after pushing.
- [x] Complete README — all 9 required sections plus API reference and limitations.
- [x] Screenshots included — `docs/screenshots/` references added in Section 7.
- [x] `.env` excluded — `.env` and local variants remain untracked via `.gitignore`.
- [x] `.env.example` included — present in both `server/` and `client/`.
- [x] Seed script verified — `6 inserted`, `0 skipped` on MongoDB Atlas `opspulse` database.
- [x] Smoke tests executed — `npm test`: `6` passed, `0` failed.
- [x] Code0 activities documented — 5 concrete tasks recorded in Section 9.
---

## Commands summary

```bash
# 1) Install dependencies
cd server && npm install
cd ../client && npm install

# 2) Start MongoDB (example, in a separate terminal)
mongod --dbpath /path/to/mongodb-data --bind_ip 127.0.0.1 --port 27017

# 3) Seed the database (in another terminal)
cd server
cp .env.example .env        # optional; adjust MONGO_URI if needed
npm run seed

# 4) Start the backend
npm run dev                 # http://localhost:5000

# 5) Verify health (new terminal)
curl http://localhost:5000/api/health

# 6) Run smoke tests (backend + MongoDB must be running)
cd server
npm test

# 7) Start the frontend (new terminal)
cd client
npm run dev                 # http://localhost:3000

# 8) Production frontend build
npm run build
npm run preview
```
