# Authentication, Cookie & Browser Security Architecture

This document describes how **CodeBridges Web Client** (`codebridgesfront`) and **Auth Service** (`codebridge-services/auth-service`) handle authentication tokens, cookies, session revocation, XSS/CSP, CSRF, and CORS.

---

## 1. No Auth Tokens in `localStorage` or `sessionStorage`

- **Access tokens (`pos_token`) and refresh tokens (`pos_refresh_token`) are NEVER stored in `localStorage` or `sessionStorage`.**
- Storing bearer or refresh tokens in `localStorage` exposes them to any injected JavaScript (XSS).
- Instead, `lib/api/client.ts` holds the active access token **strictly in JavaScript module memory** (`inMemoryAccessToken`) and automatically purges any legacy `pos_token` / `pos_refresh_token` keys from `localStorage` on startup (`purgeLegacyLocalStorageTokens()`).
- **Page reload (F5) session restore**:
  - `components/common/AppProviders.tsx` calls `bootstrapAuthSession()` before rendering protected pages when a cached user profile exists without an in-memory access token.
  - `bootstrapAuthSession()` sends a single-flight `POST /api/v1/auth/refresh` with `credentials: 'include'` and `X-XSRF-TOKEN`.
  - The browser automatically attaches the `HttpOnly` refresh cookie, and the backend returns a fresh short-lived access token into JS memory.

### Allowed vs. Forbidden Browser Storage

| Key / Data | Storage | Allowed? | Notes |
| --- | --- | --- | --- |
| Access JWT (`inMemoryAccessToken`) | JS Memory only (`lib/api/client.ts`) | Yes | Cleared on tab close / logout |
| Refresh Token (`__Host-cb_refresh` / `cb_refresh`) | `HttpOnly` Cookie | Yes | Unreadable by `document.cookie` / JS |
| Legacy `pos_token`, `pos_refresh_token` | `localStorage` / `sessionStorage` | **Forbidden** | Purged automatically on load |
| UI Preferences (`cb_user_preferences`, `cb_pos_lang`) | `localStorage` | Yes | Non-sensitive display settings |
| User Display Profile (`cb_auth_user`) | `localStorage` | Yes | Non-secret UI metadata only (no tokens) |

> **Security Note (Merchant Secrets):** `components/payments/BakongKhqrModal.tsx` and `components/settings/tabs/PaymentsSettingsTab.tsx` currently cache `cb_bakong_secret` in `localStorage` for POS KHQR terminal operations. This is **not** a user auth token, but moving it to server-side encrypted storage is recommended as a follow-up hardening task.

---

## 2. `HttpOnly`, `SameSite=Lax`, and `__Host-` Cookies

Issued by `codebridge-services/auth-service/app/Http/Controllers/Auth/AuthController.php`:

- **Production / Staging (HTTPS)**:
  - Refresh cookie: `__Host-cb_refresh`
  - Session cookie: `__Host-cb_session` (configured via `env/staging/auth.env.example`)
  - Flags: `HttpOnly`, `SameSite=Lax`, `Secure`, `Path=/`, `Domain=null` (required by the `__Host-` prefix specification to prevent subdomain cookie tossing).
- **Local Development (HTTP `localhost`)**:
  - Refresh cookie: `cb_refresh` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Domain=null`).
- Auth responses include `Cache-Control: no-store` so proxies and browsers never cache token responses.

---

## 3. Refresh Token Rotation, TTL & Reuse Revocation

- Every refresh call (`POST /api/v1/auth/refresh`) rotates the opaque refresh token via `RefreshToken::rotate()` with an explicit 30-day TTL.
- The previous refresh token is immediately invalidated.
- **Reuse detection**: If a rotated/revoked refresh token is replayed, the backend revokes the entire token family and associated session, and immediately expires the refresh cookie (`Max-Age=0`).

---

## 4. Session Revocation & Deletion on Logout

When a user logs out (`POST /api/v1/auth/logout`):

1. **Backend**:
   - Marks the active `user_sessions` record as revoked/deleted.
   - Blacklists the active JWT `jti` until its expiration.
   - Revokes the refresh token family.
   - Regenerates the CSRF token.
   - Expires both `__Host-cb_refresh` and `cb_refresh` cookies.
2. **Frontend**:
   - Clears `inMemoryAccessToken`, `inMemoryRefreshToken`, and `cb_auth_user`, and purges any legacy `localStorage` token keys.

---

## 5. XSS, CSP, CSRF & CORS Defenses

- **XSS & Security Headers (`next.config.ts`)**:
  - Global `headers()` sets:
    - `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, restricted `connect-src`)
    - `X-Frame-Options: DENY`
    - `X-Content-Type-Options: nosniff`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `Permissions-Policy: camera=(self), microphone=(), geolocation=()`
  - Never pass user-controlled data to `dangerouslySetInnerHTML` or `innerHTML`.
- **CSRF Protection (`lib/api/client.ts`)**:
  - All API requests use `credentials: 'include'`.
  - State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) automatically attach `X-XSRF-TOKEN` from the `XSRF-TOKEN` cookie.
- **Explicit CORS Allowlists (`auth-service/config/cors.php` & `operations-service/config/cors.php`)**:
  - `supports_credentials => true`.
  - Explicit `allowed_origins`, `allowed_methods`, and `allowed_headers` (no `*` wildcards).
  - Explicitly allows required custom headers (`X-Device-Id`, `X-XSRF-TOKEN`, `X-CSRF-TOKEN`, `X-App-Key`, `X-Tenant-ID`, `X-Tenant-Workspace`, `X-Target-Tenant-ID`, `X-2FA-Code`, `X-Grant-Token`, `X-Reauth-Password`, `X-Bakong-Token`, `X-Step-Up-Token`, `X-Idempotency-Key`, `Cache-Control`, `Pragma`).

---

## 6. Verification Commands

Run these checks locally before releasing auth or API client changes:

```bash
# Frontend unit & security tests (verifies zero localStorage tokens, CSRF header, credentials: include)
cd codebridgesfront
npx vitest run tests/api/GatewayClient.test.ts
npx tsc --noEmit

# Backend cookie, rotation, reuse-revocation & logout tests
cd codebridge-services/auth-service
php artisan test --filter=CookieAndRefreshSecurityTest
```
