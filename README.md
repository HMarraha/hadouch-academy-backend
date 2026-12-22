# Hadouch Academy — API

Express 5 · Prisma 7 · PostgreSQL. Every response is `{ success, data, message }`; errors are
`{ success: false, message }` with the right HTTP status.

## Scripts

| Command | |
|---|---|
| `npm run dev` | API with hot reload (`tsx watch`) |
| `npm run build` / `npm start` | compile to `dist/` / run the compiled server |
| `npm run typecheck` | type-check only |
| `npm run prisma:migrate` | create a migration after editing `prisma/schema.prisma` |
| `npm run db:setup` | apply migrations + seed: the 5 courses and the admin account from `ADMIN_*` (idempotent; never overwrites edited courses or an existing admin) |
| `npm run db:demo` | test data: 3 teachers, 4 groups, 6 students, password `Demo@2026` (refused in production) |

## Layout

```
src/
  config/env.ts               all environment variables, validated once
  common/
    middlewares/              auth (requireAuth / requireFaculty / requireDirector), validation, rate limits, errors
    mappers/                  Prisma rows → API DTOs (the contract in common/types/academy.ts)
    utils/                    passwords + tokens, upload decoding / storage, access rules
  modules/<name>/             <name>.routes | controller | service | repository | schema (zod)
    auth  courses  groups  enrollments  submissions  files  calendar  forums  director  contact
prisma/
  schema.prisma  migrations/  seed/
```

## Endpoints

| Area | Routes |
|---|---|
| Auth | `GET /api/auth/me` · `POST /api/auth/login` · `POST /api/auth/register` (creates a *pending* student) · `POST /api/auth/change-password` |
| Courses | `GET /api/courses` · `POST /api/courses` · `PATCH /api/courses/:id` · `DELETE /api/courses/:id` (director) · `POST /api/courses/:id/files` · `POST /api/courses/:id/labs` (the group's teacher) |
| Groups | `POST /api/director/groups` · `PATCH /api/director/groups/:id` · `DELETE /api/director/groups/:id` |
| Placement | `POST /api/director/enrollments` `{userId, groupId}` · `PATCH /api/director/enrollments/:id` `{groupId}` (same course) · `DELETE /api/director/enrollments/:id` |
| Learning | `GET /api/enrollments` · `POST /api/enrollments/:courseId/progress` · `GET /api/submissions` · `POST /api/courses/:courseId/lessons/:lessonId/submissions` · `PATCH /api/submissions/:id` · `GET /api/files/:fileId` · `GET /api/professor/students` |
| Community | `GET/POST /api/calendar` · `DELETE /api/calendar/:id` · `GET/POST /api/forums` · `POST /api/forums/:id/replies` · `POST /api/forums/:id/upvote` |
| Director | `GET /api/director/overview` · `POST /api/director/registrations/:id/approve` · `DELETE /api/director/registrations/:id` (reject) · `POST /api/director/users` · `PATCH /api/director/users/:id/status` · `PATCH /api/director/users/:id/password` · `DELETE /api/director/users/:id` · `PATCH /api/director/inquiries/:id` |
| Public | `POST /api/contact` · `GET /api/maps-config` · `GET /api/health` |

## Rules the API enforces

- A pending or disabled account can't sign in, and its existing session stops working.
- A student belongs to at most one group per course. A group never goes over its capacity (row lock).
- A teacher sees and reviews only the students of their own groups.
- A group with students, or a course with students, can't be deleted. The last active admin can't be disabled or deleted.
- Prices are stored in MAD centimes (`priceCents`) with a billing unit (`month`, `level` or `course`).

## Notes

- Uploaded files go to `UPLOADS_DIR` (a Docker volume); file type is checked by magic bytes, max 8 MB.
- Lab deadlines are wall-clock times; the server runs with `TZ=Africa/Casablanca`.
