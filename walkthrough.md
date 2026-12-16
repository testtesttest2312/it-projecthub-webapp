# Security Summary

**Reviewed Files**: 52
**Issues Resolved**: 3

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| CORS Preflight Headers | `backend/src/main/java/com/itprojecthub/backend/security/SecurityConfig.java` | 88 | Browser `OPTIONS` preflight allowed only `Authorization`, `Content-Type`, and `Accept`, blocking requests carrying `X-Role`, `X-Tenant-Id`, and `X-User-Id` from `src/services/api.ts`. | Medium | Fixed | Added `X-Role`, `X-Tenant-Id`, and `X-User-Id` to `corsConfigurationSource()` allowed headers while keeping explicit allowed origins (no wildcard `*`). |
| Cross-Tenant User Boundary | `backend/src/main/java/com/itprojecthub/backend/service/UserService.java` | 65, 148 | While reads, updates, and status toggles enforced `principal.getTenantId()`, `createUser` and `updateUser` accepted an arbitrary `tenantId` pointing to another tenant. | High | Fixed | Added explicit tenant ownership verification in `createUser` and `updateUser` rejecting cross-tenant writes with `403 CROSS_TENANT_FORBIDDEN`, and aligned `TenantService.java` to return only the caller's tenant. |
| Fallback Tenant Isolation | `src/services/api.ts` | 282, 403, 791, 846, 884, 960 | In offline `localStorage` fallback mode, `ADMIN` helper checks allowed cross-tenant project/user visibility and updates unlike the Spring Boot backend. | Medium | Fixed | Enforced `tenantId === currentUser.tenantId` across `canViewProject`, `getTenants`, `getUsers`, `createUser`, `updateUser`, and `toggleUserActive` in `localApi`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Authentication & Token Signing | `backend/src/main/java/com/itprojecthub/backend/security/JwtService.java`, `JwtAuthenticationFilter.java` | Signing keys are read from `JWT_SECRET` or generated ephemerally in memory via `Jwts.SIG.HS256.key().build()`; client `X-Role` / `X-Tenant-Id` headers are never trusted for identity or role elevation. |
| Role-Based Access Control | `SecurityConfig.java`, `UserController.java`, `ProjectController.java`, `TaskController.java` | Routes enforce `@PreAuthorize` and HTTP security rules (`ADMIN` for `/api/users/**`, `ADMIN`/`PROJECT_MANAGER` for project mutations and task deletion, project membership checks for `EMPLOYEE`). |
| Password Storage | `SecurityConfig.java`, `AuthService.java`, `UserService.java` | Passwords are hashed with `BCryptPasswordEncoder` and never returned in `UserDto` responses. |
| Database Queries & Validation | `ProjectRepository.java`, `TaskRepository.java`, `UserRepository.java` | Uses Spring Data JPA parameterized queries (`@Param`) with Jakarta Bean Validation (`@Valid`) and structured JSON error responses via `GlobalExceptionHandler`. |
| Frontend Dependencies | `package.json`, `bun.lock` | `bun audit` checked 257 packages and found 0 known vulnerabilities. |

## PoC Verification

### Cross-Tenant User Creation / Reassignment Attempt

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Tenant Boundary Check on User Creation and Reassignment |
| Impact | High |
| Affected File | `backend/src/main/java/com/itprojecthub/backend/service/UserService.java:65` |
| Test Scenario | Authenticated `ADMIN` in `tenant-nexum` sends `POST /api/users` with `{"tenantId": "tenant-alpencloud", ...}` |

#### How It Was Fixed
`UserService.createUser` and `UserService.updateUser` now verify that the requested `targetTenantId` matches the authenticated principal's `tenantId` (`principal.getTenantId()`) before validating or persisting any user record, returning `403 FORBIDDEN` (`CROSS_TENANT_FORBIDDEN`) otherwise. `TenantService.getTenantsForUser` also restricts tenant listing to `principal.getTenantId()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/users` enters `UserController.createUser` after `JwtAuthenticationFilter` resolves `UserPrincipal` (`tenantId = "tenant-nexum"`, `role = ADMIN`). | Authenticated principal enters service |
| 2 | `UserService.createUser` resolves `targetTenantId = "tenant-alpencloud"` and evaluates `!targetTenantId.equals(principal.getTenantId())` at `UserService.java:65`. | Condition evaluates to `true` |
| 3 | Throws `ApiException(HttpStatus.FORBIDDEN, "CROSS_TENANT_FORBIDDEN", ...)` handled by `GlobalExceptionHandler`. | **Blocked with HTTP 403** |

#### Conclusion
**Fix Verified** - Verified by static trace and asserted in `RbacSecurityIntegrationTest.adminCanManageUsersWithinOwnTenantAndCannotCrossTenants()`.

### CORS Preflight for Custom Frontend Headers

#### Summary
| Field | Value |
|---|---|
| Issue Type | Incomplete CORS Allowed-Headers List |
| Impact | Medium |
| Affected File | `backend/src/main/java/com/itprojecthub/backend/security/SecurityConfig.java:88` |
| Test Scenario | Browser on `http://localhost:5173` issues `OPTIONS /api/projects` with `Access-Control-Request-Headers: authorization,x-role,x-tenant-id,x-user-id` |

#### How It Was Fixed
Added `"X-Role"`, `"X-Tenant-Id"`, and `"X-User-Id"` to `CorsConfiguration.setAllowedHeaders(...)` in `SecurityConfig.corsConfigurationSource()` while keeping `allowedOrigins` strictly scoped to configured frontend origins.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `OPTIONS /api/projects` arrives at Spring Security's `CorsFilter` (`Customizer.withDefaults()`). | CORS preflight evaluated |
| 2 | `SecurityConfig.corsConfigurationSource()` checks `allowedOrigins` (`http://localhost:5173`, `http://localhost:3000`) and `allowedHeaders` at `SecurityConfig.java:86-95`. | Origin and all requested headers match allowlist |
| 3 | Spring Security permits `HttpMethod.OPTIONS` and responds with matching `Access-Control-Allow-Headers`. | **Preflight Handled Safely** |

#### Conclusion
**Fix Verified** - Frontend API requests carrying `Authorization`, `X-Role`, `X-Tenant-Id`, and `X-User-Id` pass CORS preflight cleanly without wildcard origins.
