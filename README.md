# Multi-tenant Course Platform

A course platform for educators to publish courses and lectures, and for students to enroll, learn, and track progress. Backend changes on this branch preserve the existing React applications, including the authentication UI in `frontend2/`.

## Technology

- Backend: Node.js, Express 5, MongoDB, Mongoose, JWT, bcryptjs, Zod
- Frontend: React and Vite (`frontend2/` is the current authentication UI)
- Media: Cloudinary uploads

## Architecture and data model

The backend is organized into Express routers (`backend/routes`), authentication/ownership middleware (`backend/middleware`), Mongoose models (`backend/db.js`), and upload/business helpers (`backend/utils`).

- Users share one collection and have `student`, `educator`, or `admin` roles.
- A channel belongs to one educator; its courses belong to that channel.
- Lectures reference one course. The lecture's `course` reference is the canonical relationship; course lecture lists are queried from the lecture collection rather than duplicated on course documents.
- A purchase enrolls one student in one course. Progress is stored separately and references completed lecture IDs.

## Local setup

Requirements: Node.js 20+ and MongoDB 4.2+ (the progress update pipeline requires update pipelines). Cloudinary credentials are needed for uploads.

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Set `MONGO_URL`, `JWT_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`, `PORT`, `CORS_ORIGINS`, and Cloudinary values in `backend/.env`. Generate a secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Before starting against an existing database, run the preflighted unique-index migration:

```powershell
npm run audit-indexes
npm run ensure-indexes
```

`npm run audit-indexes` is read-only and reports the document IDs in duplicate groups without printing their field values. It includes email duplicates after case/whitespace normalization. Review the report and take a backup before using `npm run ensure-indexes`; that migration refuses to create indexes if it finds duplicate groups. Resolve conflicts only with a reviewed data migration. Do not delete or merge records automatically.

Start the backend with `npm start` (port 3000 by default). For the Vite frontend, set `VITE_API_BASE_URL` to the backend origin; it defaults to `http://localhost:3000`.

## Authentication and authorization

Register students or educators using `POST /user/signup`; public admin registration is disabled. Login through `POST /user/login` or `POST /admin/login`. Both return the existing `{ "token": "..." }` shape. Send it as `Authorization: Bearer <token>`. JWTs expire after seven days and are checked against the configured issuer, audience, and current database user role. `GET /user/me` returns the authenticated user without password data.

Create the first administrator only from a trusted local shell after setting `ADMIN_EMAIL`, `ADMIN_PASSWORD` (12+ characters), `ADMIN_FIRSTNAME`, and `ADMIN_LASTNAME` in the process environment. The script refuses if an administrator already exists or the email belongs to another account:

```powershell
$env:ADMIN_EMAIL = Read-Host "Administrator email"
$env:ADMIN_PASSWORD = [Net.NetworkCredential]::new("", (Read-Host "Administrator password" -AsSecureString)).Password
$env:ADMIN_FIRSTNAME = Read-Host "First name"
$env:ADMIN_LASTNAME = Read-Host "Last name"
npm run provision-admin
Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD, Env:ADMIN_FIRSTNAME, Env:ADMIN_LASTNAME
```

Students may access only their own enrollment/progress. Educator course and lecture operations verify ownership through the owning channel. Public course/channel reads only return published courses, and student learning views only include published lectures.

## Main API routes

| Method | Route | Access |
| --- | --- | --- |
| POST | `/user/signup`, `/user/login` | Public |
| GET | `/user/me` | Authenticated |
| POST | `/admin/login` | Public credentials; account must have admin role |
| POST | `/admin/signup` | Disabled (`410 Gone`) |
| GET | `/course/all` | Public, published courses |
| POST | `/course/create`, GET `/course/creator` | Educator |
| POST | `/course/purchase` | Student |
| GET | `/course/enrolled` | Student |
| GET | `/course/:courseId/learn`, `/course/:courseId/progress` | Enrolled student |
| POST | `/course/:courseId/lecture/:lectureId/complete` | Enrolled student; published lecture |
| POST | `/course/:courseId/lecture`, PUT `/course/lecture-update/:lectureId` | Owning educator |
| PATCH | `/course/lecture/:lectureId/publish`, DELETE `/course/:courseId/lecture/:lectureId` | Owning educator |
| POST | `/channel`, GET `/channel/me` | Educator |
| GET | `/channels`, `/channels/search`, `/channel/:slug` | Public |

Course purchases simulate enrollment only; no payment gateway or transaction accounting is implemented.

## Database integrity and migration

Unique indexes enforce normalized user email, one channel per educator, one purchase per student/course, and one progress record per student/course. They are intentionally not built automatically on application startup. `npm run ensure-indexes` checks for existing duplicate groups first and then creates the declared indexes. Back up the database and review any data cleanup before resolving reported conflicts. Legacy `courses.lectures` values are no longer used; the migration does not delete them.

Purchase and progress writes are coordinated with compensation if progress creation fails; MongoDB transactions are not assumed. Completion updates use an atomic set operation, and returned progress percentages are calculated against the current published lecture set.

## Uploads and security notes

Uploads use temporary disk files rather than buffering large media in process memory, enforce a 500 MiB per-file limit and field-count limits, and check allowed MIME types. Cloudinary handles persistent storage. Configure file storage capacity and Cloudinary quotas appropriately.

Never commit `.env` or use the historical `user@321` JWT literal. It appeared in source code and should be considered compromised: rotate to a newly generated `JWT_SECRET`, which invalidates previously signed tokens. Do not log credentials or tokens. CORS is configured with `CORS_ORIGINS`; it is not an authorization boundary.

## Tests

Run the backend's built-in Node test suite:

```powershell
cd backend
npm test
```

The unit tests cover JWT validation/identity, role and educator ownership authorization, admin registration, enrollment compensation, progress calculations, and schema declarations. Run the HTTP/database end-to-end workflows separately:

```powershell
cd backend
npm run test:e2e
```

The E2E runner refuses to connect unless `MONGO_URL` selects `course-app-e2e-test`; it disables automatic index creation, uses process-only JWT secrets, mocks Cloudinary, and cleans up only accounts and records created by that run. It does not create indexes or run migrations. Sequential duplicate purchases are rejected by the API, but the compound unique index is still required to protect against concurrent requests. The purchase flow is simulated and does not use a payment gateway. Since there is no course-publishing endpoint, the runner marks only its own test course as published directly in the disposable test database so enrollment and progress can be exercised.

## Known limitations

- Purchases are simulated; there is no payment verification, refund, or accounting ledger.
- Educator revenue is labeled as an estimate based on purchase count and current course price.
- Upload filtering validates declared MIME types, not file contents; use a dedicated content scanner if untrusted uploads require stronger guarantees.
- There is no rate limiting, email verification, password reset, or refresh-token flow.
- Index migration must be run deliberately after reviewing any duplicate-data report.
