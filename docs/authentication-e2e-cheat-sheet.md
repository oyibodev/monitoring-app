# Authentication E2E cheat sheet

End-to-end reference for **register**, **login**, **logout**, **JWT**, **Bearer tokens**, **access vs refresh tokens**, and how the **frontend** (Nuxt) and **backend** (Symfony + API Platform + Lexik) fit together with the **database**.

Use this when wiring auth again or when something returns 401.

---

## Table of contents

1. [Glossary](#glossary)
2. [One-page mental model](#one-page-mental-model)
3. [What this repo uses today](#what-this-repo-uses-today)
4. [Database layer](#database-layer)
5. [Backend (Symfony)](#backend-symfony)
6. [Frontend (Nuxt)](#frontend-nuxt)
7. [Flows step by step](#flows-step-by-step)
8. [Interceptors, guards, and where logic lives](#interceptors-guards-and-where-logic-lives)
9. [Refresh tokens (not installed yet)](#refresh-tokens-not-installed-yet)
10. [CORS, proxy, and headers](#cors-proxy-and-headers)
11. [Quick reference tables](#quick-reference-tables)
12. [Implementation checklist](#implementation-checklist)
13. [Troubleshooting](#troubleshooting)

---

## Glossary

| Term | Plain English |
|------|----------------|
| **Authentication** | Proving who you are (email + password, then JWT). |
| **Authorization** | What you are allowed to do (`ROLE_USER`, voters, `access_control`). |
| **JWT** | A signed string the server issued. It encodes claims (e.g. user id, email, expiry). The server verifies the signature on each request. |
| **Access token** | The credential used on API calls. With Lexik, the JSON field is usually `token`; it behaves like an OAuth access token. |
| **Bearer token** | How the client sends the access token: `Authorization: Bearer <jwt>`. |
| **Refresh token** | A separate, longer-lived secret used only to obtain a new access token without re-entering the password. Often stored in the DB as an entity (this repo does **not** have this yet). |
| **Session (server)** | Symfony stores data on the server keyed by a session cookie. Your `api` firewall is **stateless**: it does not use this for `/api/`. |
| **sessionStorage / localStorage** | Browser APIs where the **SPA** keeps the JWT (client-side). Not the same as a server session. |
| **Firewall** | Symfony security rule set matched by URL pattern (`api` vs `main`). |
| **Guard / middleware (frontend)** | Runs before a page loads; redirects if not logged in (or if already logged in on login page). |
| **Interceptor (frontend)** | Attaches the Bearer header to every API request; optionally retries after refresh on 401. |

---

## One-page mental model

```text
┌─────────────┐     register/login      ┌──────────────┐     SQL        ┌──────────┐
│   Browser   │ ───────────────────────▶│   Symfony    │ ────────────▶ │ PostgreSQL│
│  (Nuxt SPA) │                         │  + Lexik JWT │               │  user     │
└─────────────┘                         └──────────────┘               └──────────┘
       │                                         │
       │  API calls: Authorization: Bearer …   │
       └─────────────────────────────────────────┘
              (stateless: no server session for /api/)
```

**Nightclub analogy**

1. **Register** — name on the list (row in `user` table, password hashed).
2. **Login** — show ID; get a **wristband** (JWT).
3. **API request** — staff scan wristband every time; they do not remember you at the bar (`stateless`).
4. **Refresh token** (optional, future) — a **ticket** kept in your wallet to get a **new** wristband without showing ID again; the club can void tickets in the database.

```mermaid
sequenceDiagram
    participant UI as Nuxt (browser)
    participant Store as sessionStorage / memory
    participant Auth as POST /auth (main firewall)
    participant API as /api/* (api firewall + JWT)
    participant DB as Database

  Note over UI,DB: Register
    UI->>API: POST /api/auth/register or POST /api/users
    API->>DB: INSERT user (hashed password)

  Note over UI,DB: Login
    UI->>Auth: POST /auth { email, password }
    Auth->>DB: load user, verify hash
    Auth-->>UI: { token: "eyJ..." }
    UI->>Store: save access JWT

  Note over UI,DB: Protected API
    UI->>Store: read token
    UI->>API: GET /api/... Authorization Bearer eyJ...
    API-->>UI: 200 JSON

  Note over UI,DB: Optional future refresh
    UI->>API: POST /token/refresh { refresh_token }
    API->>DB: validate refresh_token row
    API-->>UI: new access JWT
```

---

## What this repo uses today

| Piece | Technology | Notes |
|-------|------------|--------|
| Backend API | API Platform 5, prefix `/api` | Resource discovery in `config/packages/api_platform.yaml` |
| Login + JWT issue | Lexik JWT + `json_login` on **`main`** firewall | `check_path: /auth` — **`POST /auth`**, body keys `email`, `password` |
| API protection | `api` firewall: `pattern: ^/api/`, `jwt: ~`, `stateless: true` | Bearer JWT required unless `access_control` says public |
| Frontend | Nuxt 4 + `nuxt-auth-utils` (`useUserSession`) | Middleware `authenticated` / `guest` — **not yet wired to Lexik JWT** |
| Register (intended) | `POST /api/auth/register` in `AuthController` | Backend handler mostly stubbed; frontend `register.vue` already calls this URL |
| Register (alternate) | API Platform `POST /api/users` on `User` | `UserPasswordHasher` hashes `plainPassword`; must be **public** in security when used for signup |
| Refresh tokens | **Not installed** | No `refresh_token` table; no Gesdinet bundle in `composer.json` |

**Important path split**

| URL | Purpose |
|-----|---------|
| `POST /auth` | Real JWT login (Symfony `json_login`, Lexik success handler) |
| `POST /api/auth/login` | Route exists on `AuthController` but method is **empty** — does not log in |
| `POST /api/auth/register` | Intended registration (finish `RegistrationService` + controller) |
| `GET/POST /api/...` | API Platform + custom routes under JWT firewall |

Align frontend login to **`POST /auth`** (or change `check_path` and Lexik OpenAPI config to match one canonical URL).

---

## Database layer

### `user` table (migration)

From `backend/migrations/Version20261224114457.php`:

| Column | Role |
|--------|------|
| `id` | Primary key |
| `email` | Unique login identifier |
| `password_hash` / `password` | **Hashed** password only (never store plaintext) |
| `roles` | JSON array (e.g. `ROLE_USER`) |

Doctrine maps `App\User\Entity\User` from `src/User/Entity/` (see `config/packages/doctrine.yaml`). The PHP class file should use the **same namespace** as that mapping (`App\User\Entity`) so autoload and security providers stay consistent.

### Password hashing flow (register / user create)

1. Client sends **plain** password once.
2. `UserPasswordHasher` (API Platform processor) or `RegistrationService` calls Symfony `UserPasswordHasherInterface`.
3. Persist only the hash; clear `plainPassword` from the entity before flush.
4. Login later compares plain input to hash via the same hasher config (`security.password_hashers`).

### Refresh token table (future)

Typical columns when you add Gesdinet or a custom entity:

| Column | Role |
|--------|------|
| `refresh_token` | Opaque string the client sends |
| `username` / `user_id` | Owner |
| `valid` | Expiry datetime |
| (optional) | Revoked flag, family id for rotation |

---

## Backend (Symfony)

### Two firewalls

Defined in `config/packages/security.yaml`.

**`dev`** — profiler/assets, security off.

**`api`** — URLs matching `^/api/`:

- `stateless: true` → no session for identity.
- `jwt: ~` → Lexik JWT authenticator reads `Authorization: Bearer …`.
- `provider: users` → load `App\User\Entity\User` by token claims.

**`main`** — everything else that did not match `api` (including `/auth`):

- `json_login` → `POST /auth` with JSON `email` + `password`.
- Success → `lexik_jwt_authentication.handler.authentication_success` → JSON `{ "token": "..." }`.

Firewall order: first match wins (`dev` → `api` → `main`).

### User provider

```yaml
providers:
    users:
        entity:
            class: App\User\Entity\User
            property: email
```

Used for login (lookup by email) and for JWT validation (rebuild user from claims).

### `access_control` (first match wins)

Public paths must appear **before** catch-all rules. With API prefix `/api`, doc routes are usually under `/api/docs`, not only `/docs`.

Current rules include `^/auth` as public. Anything under `^/api/` that is not explicitly public is protected by the `api` firewall JWT requirement plus your access rules.

### Lexik configuration

`config/packages/lexik_jwt_authentication.yaml`:

- Signs JWT with `JWT_SECRET_KEY` / `JWT_PUBLIC_KEY` (see `.env`).
- Default **`token_ttl`**: 3600 seconds (1 hour) unless you change it.
- Response field name: **`token`** (not `access_token`).

Optional later:

```yaml
lexik_jwt_authentication:
    api_platform:
        enabled: true
        check_path: /auth
        username_path: email
        password_path: password
```

### API Platform + OpenAPI

- Swagger UI: typically `http://localhost:8000/api/docs`.
- `api_platform.swagger.api_keys` documents `Authorization` header for “Authorize” in Swagger.

API Platform does **not** issue tokens; it only serves resources once Symfony authenticates the request.

### Logout on a stateless JWT API

There is no server session to destroy. Logout means:

1. **Client** deletes JWT from `sessionStorage` / memory.
2. **Optional server**: revoke refresh token rows; add JWT to a **blocklist** until `exp` (Lexik `blocklist_token`) if you need immediate invalidation.

`AuthController::logout` is a placeholder until you define behavior (e.g. clear refresh token in DB).

---

## Frontend (Nuxt)

### Runtime and proxy

`frontend/nuxt.config.ts`:

- `runtimeConfig.public.apiBase` — backend origin (e.g. `http://localhost:8000`).
- `routeRules`: `/api/**` proxied to `http://backend:8000/api/**` in Docker.

Login URL **`/auth`** is **not** under `/api/` on the backend. From the browser you either:

- Call `http://localhost:8000/auth` directly (`apiBase`), or
- Add a Nuxt proxy rule for `/auth` → backend.

### Route middleware (“guards”)

| File | Role |
|------|------|
| `middleware/authenticated.ts` | If `!loggedIn` → redirect to `/login` |
| `middleware/guest.ts` | If `loggedIn` → redirect to `/` |

Used via `definePageMeta({ middleware: 'guest' | 'authenticated' })` on `login.vue`, `register.vue`, `index.vue`.

These use **`nuxt-auth-utils`** (`useUserSession()`). That is separate from Lexik until you:

1. On login success, store the JWT and set session state (`loggedIn`).
2. On logout, clear both.

### Pages (current)

- **`login.vue`** — form only; does not yet `POST /auth` or save token.
- **`register.vue`** — `POST /api/auth/register` via `$fetch` (proxied `/api/...`).
- **`index.vue`** — protected by `authenticated` middleware.

### Types

`frontend/app/types/api/user.ts` — `RegisterRequest`, `LoginRequest`, `UserResponse`.

---

## Flows step by step

### 1. Register

**Target flow (AuthController path — matches `register.vue`):**

```http
POST /api/auth/register
Content-Type: application/json

{ "email": "user@example.com", "password": "min 8 chars" }
```

1. Nuxt validates form (including confirm password).
2. Request hits Symfony `api` firewall → today likely needs **PUBLIC_ACCESS** for this path.
3. Controller validates `RegisterRequest`, calls `RegistrationService`.
4. Service creates `User`, hashes password, `flush()` to DB.
5. Response `201` + safe user JSON (no password).

**Alternate: API Platform**

```http
POST /api/users
Content-Type: application/json

{ "email": "...", "plainPassword": "..." }
```

Uses serialization groups `user:create` and `UserPasswordHasher` processor.

### 2. Login (Lexik — canonical backend path)

```http
POST /auth
Content-Type: application/json

{ "email": "user@example.com", "password": "secret" }
```

**Success (200):**

```json
{ "token": "eyJhbGciOiJSUzI1NiIs..." }
```

**Failure (401):** Lexik failure handler JSON error.

**Frontend should:**

1. `POST` to `{apiBase}/auth` (not only `/api/auth/login` unless you reconfigure backend).
2. Save `token` in `sessionStorage` or memory (and optionally set `useUserSession` / user profile).
3. Redirect to `/`.

### 3. Authenticated API call

```http
GET /api/users
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
Accept: application/ld+json
```

1. `api` firewall JWT authenticator validates signature and `exp`.
2. User loaded; API Platform runs operation.
3. Missing/invalid token → **401** → frontend interceptor or page logic sends user to login (or tries refresh).

### 4. Logout

**Client-only (minimum):**

- Remove token from storage.
- Reset `useUserSession` / composable state.
- `navigateTo('/login')`.

**With refresh tokens (future):**

- `POST /api/token/invalidate` with refresh token → delete DB row.
- Then clear client storage.

---

## Interceptors, guards, and where logic lives

### Frontend layers

```text
User navigates to /dashboard
        │
        ▼
┌───────────────────┐
│ Route middleware  │  authenticated.ts — “is loggedIn?” (UI gate)
│ (guard)           │  Does NOT call the API by itself
└─────────┬─────────┘
          ▼
┌───────────────────┐
│ Page / component  │  login.vue, register.vue
└─────────┬─────────┘
          ▼
┌───────────────────┐
│ HTTP client       │  $fetch / useFetch / axios instance
│ (interceptor)     │  • Attach Authorization: Bearer <token>
│                   │  • On 401: refresh OR redirect to login
└─────────┬─────────┘
          ▼
     Backend /api/*
```

**Guard (middleware)** — routing: “Should we show this page?”

**Interceptor** — HTTP: “Attach credentials to every API call.”

Both should agree on what “logged in” means (token present and not expired).

### Nuxt: example interceptor pattern (`$fetch.create`)

Not in the repo yet; typical pattern:

```ts
// plugins/api.client.ts (conceptual)
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()

  const api = $fetch.create({
    baseURL: config.public.apiBase,
    onRequest({ options }) {
      const token = sessionStorage.getItem('access_token')
      if (token) {
        const headers = new Headers(options.headers as HeadersInit)
        headers.set('Authorization', `Bearer ${token}`)
        options.headers = headers
      }
    },
    async onResponseError({ response }) {
      if (response.status === 401) {
        // try refresh, or clear storage and navigateTo('/login')
      }
    },
  })

  return { provide: { api } }
})
```

Use `const { $api } = useNuxtApp()` in pages instead of raw `$fetch` for protected calls.

Register can use proxied `/api/auth/register`; login should use `apiBase + '/auth'`.

### Backend “guards”

| Layer | What it does |
|-------|----------------|
| **Firewall** | JWT or json_login per URL pattern |
| **access_control** | Path → role (`PUBLIC_ACCESS`, `IS_AUTHENTICATED_FULLY`) |
| **#[IsGranted]** / voters | Fine-grained on controllers or API Platform operations |
| **API Platform `security`** on operations | Public POST for register vs protected GET collection |

---

## Refresh tokens (not installed yet)

### Why

- Access JWT stays **short** (limits damage if stolen).
- User stays logged in via **refresh** without typing password again.
- Server can **revoke** refresh tokens in the DB (logout all devices).

### How it extends the flow

1. **Login** returns `{ token, refresh_token }` (Gesdinet + Lexik).
2. Browser stores both (refresh often in `httpOnly` cookie for XSS hardening).
3. On **401** from expired access JWT, interceptor calls `POST /api/token/refresh` with refresh token.
4. Server validates **RefreshToken** entity → new access JWT (and optionally rotates refresh token).

### Composer hint

Lexik’s docs suggest `gesdinet/jwt-refresh-token-bundle`. After install: entity, migration, firewall exception for refresh path, update frontend interceptor.

Until then: on 401, redirect to **login** — no refresh entity involved.

---

## CORS, proxy, and headers

### Nelmio CORS (`backend/config/packages/nelmio_cors.yaml`)

- `^/api/`: allows origins `*`, methods GET/POST/…, headers include `Authorization` on defaults; path-specific config adds `X-Custom-Auth`.
- For local SPA on another port, ensure `Authorization` is in `allow_headers` for the paths you use (including `/auth` if called cross-origin from `localhost:3000`).

### Nuxt proxy

`register.vue` uses `/api/auth/register` → proxied to backend. **`/auth` is not proxied** by default — login must use full `apiBase` or add a proxy rule.

### Required headers

| Request | Headers |
|---------|---------|
| Login | `Content-Type: application/json` |
| API with JWT | `Authorization: Bearer <token>`, `Content-Type: application/json` |
| API Platform | Often `Accept: application/ld+json` or `application/json` |

---

## Quick reference tables

### Backend endpoints (intended steady state)

| Action | Method | Path | Auth |
|--------|--------|------|------|
| Login (JWT) | POST | `/auth` | Public |
| Register | POST | `/api/auth/register` | Public |
| Register (alt) | POST | `/api/users` | Public (configure explicitly) |
| Current user / users CRUD | * | `/api/users`, … | Bearer JWT |
| API docs | GET | `/api/docs` | Public (fix `access_control` prefix) |
| Refresh (future) | POST | `/api/token/refresh` | Public + valid refresh token body |

### Where tokens live

| Location | Holds | Cleared on |
|----------|--------|------------|
| `sessionStorage` | access JWT (SPA choice) | tab close / logout |
| `localStorage` | JWT (persists) | logout |
| memory / composable | JWT | refresh page if not persisted |
| PostgreSQL `user` | password **hash** only | — |
| PostgreSQL `refresh_token` (future) | refresh secret | logout / expiry / rotation |

### Symfony vs browser “session”

| | Server session | JWT stateless API |
|--|----------------|-------------------|
| Identity stored | Server | Claims inside JWT + optional DB for refresh |
| Cookie | `PHPSESSID` | Optional; usually Bearer header |
| Your `/api/` firewall | Not used (`stateless: true`) | Yes |

---

## Implementation checklist

Use when wiring auth from scratch in this monorepo.

### Backend

- [ ] Align `User` namespace with Doctrine mapping (`App\User\Entity`).
- [ ] Fix `password_hashers` class to match `User` entity FQCN.
- [ ] Finish `RegistrationService` + `AuthController::register`.
- [ ] Mark register (and optionally `POST /api/users`) as `PUBLIC_ACCESS`.
- [ ] Fix `access_control` for `/api/docs`, `/api/contexts`, public register/login paths.
- [ ] Point frontend login at `POST /auth` or unify `check_path` with `/api/auth/login`.
- [ ] (Optional) Lexik `api_platform` + `swagger.http_auth` for Swagger Authorize.
- [ ] (Optional) Gesdinet refresh tokens + migration + logout invalidation.

### Frontend

- [ ] Login: `POST {apiBase}/auth`, store `token`.
- [ ] Sync `useUserSession` with token presence (or replace with custom `useAuth` composable).
- [ ] `$fetch` plugin: Bearer interceptor + 401 handler.
- [ ] Proxy or CORS for `/auth` from dev origin.
- [ ] Logout: clear storage + session state.

### Verify

```bash
# backend
cd backend && symfony console lint:container
symfony console debug:router | grep -E 'auth|api/docs'

# manual
curl -X POST http://localhost:8000/auth -H 'Content-Type: application/json' \
  -d '{"email":"a@b.c","password":"password"}'
curl http://localhost:8000/api/users -H "Authorization: Bearer <token>"
```

---

## Troubleshooting

| Symptom | Likely cause |
|---------|----------------|
| 401 on every `/api/` call | Missing `Authorization: Bearer`, expired JWT, wrong key pair in `.env` |
| Login 404 | Wrong URL (`/api/auth/login` vs `/auth`) |
| Register 401 | Register path not `PUBLIC_ACCESS` under `api` firewall |
| CORS error on login | Browser calls `localhost:8000/auth` from `localhost:3000` without CORS on `/auth` |
| `loggedIn` true but API 401 | Middleware uses session utils; API calls do not send JWT (no interceptor) |
| Password never matches | `password_hashers` FQCN ≠ entity class used at login |
| User not in API docs | `mapping.paths`, namespace, or `#[ApiResource]` missing |
| Token works until hour then stops | `token_ttl` expired; implement refresh or re-login |

---

## File map (this repo)

| Area | Path |
|------|------|
| Security | `backend/config/packages/security.yaml` |
| Lexik | `backend/config/packages/lexik_jwt_authentication.yaml` |
| API Platform | `backend/config/packages/api_platform.yaml`, `config/routes/api_platform.yaml` |
| User entity | `backend/src/User/Entity/User.php` |
| Password hashing on write | `backend/src/User/State/UserPasswordHasher.php` |
| Auth routes | `backend/src/User/Controller/AuthController.php` |
| CORS | `backend/config/packages/nelmio_cors.yaml` |
| Nuxt middleware | `frontend/app/middleware/authenticated.ts`, `guest.ts` |
| Login / register UI | `frontend/app/pages/login.vue`, `register.vue` |
| Nuxt config | `frontend/nuxt.config.ts` |

---

## Related reading

- [Symfony Security](https://symfony.com/doc/current/security.html)
- [Lexik JWT Authentication Bundle](https://github.com/lexik/LexikJWTAuthenticationBundle/blob/3.x/Resources/doc/index.rst)
- [API Platform Security](https://api-platform.com/docs/core/security/)
- Architecture ADR folder: `docs/architecture/`