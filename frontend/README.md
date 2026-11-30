# SchoolDesk — Frontend W1

Next.js 16 App Router frontend for the .NET 10 school management API in `../backend`. The principal workspace implements school registration, login/logout, campus switching, classes and sections, subjects, student admissions/profiles/status changes, and school settings. Fees, attendance, exams, finance, homework and teachers use the requested ComingSoon pages.

## Run

Use Node.js 20.9 or newer. From `E:\school-management-system\frontend`:

```powershell
npm install
Copy-Item .env.example .env.local
```

Edit `.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000/api
AUTH_SECRET=<your-random-secret>
NEXTAUTH_URL=http://localhost:3000
AUTH_TRUST_HOST=true
```

Generate a fresh Auth.js secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Paste that result into `AUTH_SECRET`. Keep `.env.local` untracked. A working local file with a randomly generated secret was created during implementation, so copying the example is needed only when starting a fresh checkout or resetting configuration.

Start the migrated and seeded backend first; see [the backend run guide](../backend/README.md). Its default local URL is `http://localhost:5000`. The frontend base URL **must include `/api`**. The base URL is evaluated on the Next.js server, so it must be reachable from the Node.js process.

```powershell
npm run dev
```

Open **http://localhost:3000**. With the backend DEMO seed, sign in using school code `DEMO`, username `admin`, password `admin12345`. New schools can be registered at `/signup`.

On Windows PowerShell, if the execution policy blocks `npm.ps1` or `npx.ps1`, use `npm.cmd` and `npx.cmd` for the same commands. Changing the execution policy is unnecessary.

Production commands:

```powershell
npm run build
npm start
```

Configure `NEXTAUTH_URL` with the deployed HTTPS frontend URL, a unique production `AUTH_SECRET`, and `NEXT_PUBLIC_API_URL` with the running API URL. The server-side API adapter handles browser requests on the frontend's own origin. The backend's production CORS configuration should still list the deployed frontend origin.

## Structure

See [FILES.txt](FILES.txt) for the complete inventory.

```text
src/
  app/
    (auth)/                       Login, signup, centered/split auth layout
    (dashboard)/                  Server layout, loading/error boundaries
      dashboard/                  Overview, classes, subjects, students,
                                  student profiles, settings, six stubs
    api/
      auth/[...nextauth]/          Auth.js handlers
      backend/[...path]/           Authenticated .NET API adapter
      active-campus/              Validated HttpOnly campus cookie
      setup/                      Public school-registration adapter
      upload/                     Authenticated image upload
      uploads/[id]/               School-scoped image reads
    layout.tsx                    Root layout and providers
    globals.css
  components/
    ui/                           Official shadcn/ui New York components
    layout/                       AppShell, Sidebar, Topbar, CampusSwitcher,
                                  SessionBadge, UserMenu
    shared/                       PageHeader, EmptyState, ConfirmDialog,
                                  DataTable, FormField, LoadingSkeleton,
                                  ComingSoon and reusable field helpers
    features/                     Auth, classes, subjects, students,
                                  settings and overview components
  hooks/                          TanStack Query hooks and use-toast
  lib/                            Typed API clients, Auth.js, query keys,
                                  shared Zod schemas, adapters and utilities
  types/                          Backend DTO/domain types and auth augmentation
  proxy.ts                        Next.js 16 dashboard protection
scripts/verify-http.mjs            Native HTTP integration checks
tests/foundation.spec.ts           Browser acceptance test
```

The route files stay thin. Components and hooks do not import route modules. `src/lib/api-client.ts` is the only module that constructs backend URLs. Server components use it with `auth()`; client hooks call the same-origin API adapter through `api-browser.ts`. No axios is used.

Server-rendered data hydrates TanStack Query. Query keys include campus and filter selections. Mutations invalidate their related queries. The QueryClient is scoped to the authenticated user, and signing out cancels and clears its data. Campus changes update a validated cookie and refresh server data; the content remounts to clear the previous campus's forms and filters.

Forms use react-hook-form and shared Zod schemas. Backend field errors map back onto fields. Conflicts such as duplicate subjects or deleting sections with students appear as error toasts. Dialogs, selects, menus and the mobile navigation drawer use Radix-based shadcn primitives. Tables scroll horizontally and keep the first column sticky. The main layouts include loading and error states.

## Authentication and photos

Auth.js v5's Credentials provider calls the .NET login endpoint. The backend token is stored in Auth.js's encrypted HttpOnly session cookie and exposed on the typed session as requested. It is never stored in localStorage. The original backend token expiration is checked even if the Auth.js cookie is renewed. Both Proxy and the server layout guard dashboard routes; protected API calls require a principal session.

Registration calls the setup adapter, then signs in with the same credentials through Auth.js. A failed automatic sign-in after successful registration can be retried without creating the school again. Error messages for login remain generic.

Student photos accept JPEG, PNG and WebP up to 2 MB, with file-signature checking. They are stored under `.uploads/<schoolId>/` using random filenames. Reads require a valid principal session and resolve only within that principal's school directory. Uploads and reads use same-origin routes. Local disk storage requires persistent storage when deployed; an object-storage implementation can replace it later without changing student DTOs.

## Integration choices and backend gaps

The existing backend is unchanged.

- **Next.js 16:** uses `src/proxy.ts` in place of the requested `middleware.ts`, following the current [Next.js convention](https://nextjs.org/docs/app/getting-started/proxy).
- **Class counts:** the backend's class DTO contains only `id`, `campusId`, `name` and `level`. The Next.js adapter derives section badges/counts and active student counts from the existing endpoints.
- **Campus/class student filters:** the backend only supports section/status/search filters. The adapter reads the school's paginated roster, applies campus/class/section/status/search filters on the server, then paginates. This preserves accurate totals for W1. Moving these filters/counts into backend SQL is the next scaling step for larger rosters.
- **Admission numbers:** a campus-wide suggested next number is derived from existing numeric suffixes. It remains editable; concurrent admissions can still produce a backend uniqueness conflict, which is shown to the user.
- **Academic session badge:** the API exposes no active-session endpoint or session fields on settings. The badge therefore says “Session unavailable” with an explanatory tooltip; it does not invent session dates.
- **Photos:** authenticated school-scoped disk storage is used instead of publicly readable `public/uploads` files.
- **PATCH semantics:** the backend merges non-null values and cannot clear nullable fields. Existing date-of-birth and roll-number fields therefore require replacement values when edited. Optional text fields can be emptied.
- **Client state:** React context carries the campus chosen by the server cookie. Zustand is unnecessary for this scope.
- **Auth.js v5:** installed and pinned as `5.0.0-beta.32`, the available v5 release channel at implementation time.

Campuses can be created through the existing backend `POST /api/campuses` endpoint/Swagger; the requested W1 frontend includes the campus switcher rather than a separate campus-management screen.

## Checks

```powershell
npx tsc --noEmit
npm run build
npm run format:check
```

The native HTTP suite requires both frontend and backend to be running, with a **disposable migrated and DEMO-seeded database**:

```powershell
npm run test:http
```

It creates an isolated test school and verifies Auth.js CSRF/session/login/logout, public/protected routes, campus cookies, class/section/subject/student CRUD, derived counts, admission suggestions, search and status filters, left/restore, settings persistence, ComingSoon pages, protected image uploads, cross-school isolation and rejected mutation origins. It does not change DEMO records.

The Playwright test uses installed Microsoft Edge and also checks form validation, actual clicks, responsive navigation and browser runtime errors:

```powershell
npm run test:e2e
```

Use `E2E_BASE_URL` to override `http://localhost:3000`. If Edge is unavailable, install a Playwright-supported browser and adjust `playwright.config.ts`.

**Verification recorded during implementation:** TypeScript and an optimized production build passed; 119 native HTTP integration assertions passed against the real Auth.js and .NET API. Browser interaction/visual verification was not completed: Computer Use stopped because it could not reliably identify the current browser URL. The Playwright test is supplied for local execution and was not run as a fallback around that restriction.
