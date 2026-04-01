# nestjs-rbac-abac-boilerplate

> Production-ready NestJS boilerplate with a 6-layer authorization pipeline combining **RBAC** (Role-Based Access Control) and **ABAC** (Attribute-Based Access Control) — built for multi-branch SaaS CRM backends.

A reusable starting point for any NestJS application that needs fine-grained, policy-driven access control across multiple branches and departments.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | NestJS 10 (TypeScript) |
| Primary DB | PostgreSQL 14+ via TypeORM 0.3 |
| Policy Store | MongoDB 6+ via Mongoose 8 |
| Auth | JWT (access + refresh) via Passport |
| Validation | class-validator + class-transformer |
| Logging | Winston + nest-winston |
| Password Hashing | bcryptjs |

---

## Features

- **Multi-branch architecture** — strict branch isolation enforced at the guard layer
- **6-layer authorization pipeline** — JWT → Super Admin → Branch → Branch Admin → RBAC → ABAC
- **RBAC** — flat permission keys (`lead:read`, `user:create`, etc.) assigned via roles
- **ABAC engine** — MongoDB-backed policy evaluation with template variables (`{{user.id}}`) and operators (`$in`, `$gt`, `$exists`, etc.)
- **Explicit deny** — deny policies always override allow policies regardless of priority
- **JWT access + refresh tokens** — short-lived access (15m), long-lived refresh (7d) with hashed storage
- **Structured response envelope** — all responses wrapped via `TransformInterceptor`
- **Global exception filter** — consistent error shape across all endpoints
- **TypeORM migrations** — no `synchronize: true` in production
- **Database seeding** — seeds PostgreSQL roles/users and MongoDB ABAC policies in one command
- **Sales pipeline** — lead stage tracking with full movement history

---

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 20 |
| PostgreSQL | ≥ 14 |
| MongoDB | ≥ 6 |

---

## Installation

```bash
git clone https://github.com/<your-org>/nestjs-rbac-abac-boilerplate.git
cd nestjs-rbac-abac-boilerplate
npm install
```

---

## Environment Setup

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

| Variable | Description | Default |
|---|---|---|
| `NODE_ENV` | Runtime environment | `development` |
| `PORT` | HTTP port | `3000` |
| `POSTGRES_HOST` | PostgreSQL host | `localhost` |
| `POSTGRES_PORT` | PostgreSQL port | `5432` |
| `POSTGRES_USER` | PostgreSQL user | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL password | — |
| `POSTGRES_DB` | PostgreSQL database name | `rbac_abac_db` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/rbac_abac_db` |
| `JWT_ACCESS_SECRET` | Secret for access tokens | **change in prod** |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens | **change in prod** |
| `JWT_ACCESS_EXPIRES_IN` | Access token TTL | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token TTL | `7d` |
| `BCRYPT_ROUNDS` | bcrypt cost factor | `12` |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins | `*` |

---

## Quick Start

```bash
# 1. Run PostgreSQL migrations
npm run migration:run

# 2. Seed both databases
npm run seed

# 3. Start in development (watch mode)
npm run start:dev
```

Server: `http://localhost:3000`

### Seed Credentials

| Role | Email | Password |
|---|---|---|
| Super Admin | superadmin@example.com | SuperSecret123! |
| Branch Admin | branchadmin@example.com | BranchAdmin123! |
| Sales Agent | agent@example.com | Agent1234! |

---

## Migration Commands

```bash
# Generate migration from entity changes
npm run migration:generate -- src/database/migrations/MigrationName

# Run pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert
```

---

## Authorization Pipeline

Every protected request passes through 6 ordered layers:

```
Request
   │
   ▼
1. JwtAuthGuard          Validates Bearer token → populates req.user
   │
   ▼
2. Super Admin Check     is_super_admin = true → ALLOW ALL
   │
   ▼
3. BranchGuard           Enforces branch_id isolation
   │
   ▼
4. Branch Admin Override is_branch_admin = true → skip RBAC + ABAC
   │
   ▼
5. PermissionsGuard      Checks flat permission keys from user's roles
   │
   ▼
6. PoliciesGuard (ABAC)  Evaluates MongoDB policies against resource data
   │
   ▼
Handler
```

---

## ABAC Policy Examples

Policies are stored in MongoDB and evaluated at runtime.

**Agents read only their own leads:**
```json
{
  "name": "Agents read own leads",
  "resource": "lead",
  "action": "read",
  "effect": "allow",
  "conditions": { "assigned_to": "{{user.id}}" },
  "branchScoped": true,
  "priority": 10
}
```

**Deny reading lost leads for agents:**
```json
{
  "name": "Deny closed-lost reads for agents",
  "resource": "lead",
  "action": "read",
  "effect": "deny",
  "conditions": { "status": { "$in": ["lost"] } },
  "branchScoped": true,
  "priority": 20
}
```

**Supported operators:** `$eq` `$ne` `$in` `$nin` `$gt` `$gte` `$lt` `$lte` `$exists`

**Template variables:** `{{user.id}}` `{{user.branch_id}}` `{{user.department_id}}` `{{resource.*}}`

---

## API Reference

Base URL: `/api/v1/`

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/auth/login` | Login — returns access + refresh tokens |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Invalidate refresh token |
| GET | `/auth/me` | Get authenticated user profile |

### Branches
| Method | Route | Auth |
|---|---|---|
| GET | `/branches` | JWT |
| POST | `/branches` | Super Admin |
| GET | `/branches/:id` | JWT |
| PATCH | `/branches/:id` | Super Admin |
| DELETE | `/branches/:id` | Super Admin |

### Departments
| Method | Route | Auth |
|---|---|---|
| GET | `/departments` | JWT |
| POST | `/departments` | JWT + branch admin |
| GET | `/departments/:id` | JWT |
| PATCH | `/departments/:id` | JWT |
| DELETE | `/departments/:id` | JWT |

### Users
| Method | Route | Permission |
|---|---|---|
| GET | `/users` | `user:read` |
| POST | `/users` | `user:create` |
| GET | `/users/:id` | `user:read` |
| PATCH | `/users/:id` | `user:update` |
| DELETE | `/users/:id` | `user:delete` |
| POST | `/users/:id/roles` | `user:manage-roles` |
| DELETE | `/users/:id/roles/:roleId` | `user:manage-roles` |

### Roles & Permissions
| Method | Route | Permission |
|---|---|---|
| GET | `/roles` | `role:read` |
| POST | `/roles` | `role:create` |
| POST | `/roles/:id/permissions/:permId` | `role:manage-permissions` |
| GET | `/permissions` | `permission:read` |
| POST | `/permissions` | `permission:create` |

### Leads
| Method | Route | Auth |
|---|---|---|
| GET | `/leads` | `lead:read` + ABAC post-filter |
| POST | `/leads` | `lead:create` + ABAC |
| GET | `/leads/:id` | `lead:read` + ABAC |
| PATCH | `/leads/:id` | `lead:update` + ABAC |
| DELETE | `/leads/:id` | `lead:delete` + ABAC |

### Pipeline
| Method | Route | Permission |
|---|---|---|
| GET | `/pipeline` | `pipeline:read` |
| POST | `/pipeline` | `pipeline:create` |
| POST | `/pipeline/:id/stages` | `pipeline:update` |
| POST | `/pipeline/move-lead` | `lead:update` |
| GET | `/pipeline/leads/:id/history` | `lead:read` |

### ABAC Policies
| Method | Route | Auth |
|---|---|---|
| GET | `/abac/policies` | Super Admin |
| POST | `/abac/policies` | Super Admin |
| PATCH | `/abac/policies/:id` | Super Admin |
| DELETE | `/abac/policies/:id` | Super Admin |

---

## Project Structure

```
src/
├── config/                    # App, DB, JWT config factories
├── common/
│   ├── decorators/            # @Roles @Permissions @CheckPolicies @BranchScoped @CurrentUser
│   ├── filters/               # HttpExceptionFilter — global error envelope
│   ├── guards/                # BranchGuard RolesGuard PermissionsGuard PoliciesGuard
│   ├── interceptors/          # TransformInterceptor — response envelope
│   └── interfaces/            # JwtPayload RequestWithUser
├── database/
│   ├── entities/              # 11 TypeORM entities (PostgreSQL)
│   ├── migrations/            # SQL migration files
│   ├── schemas/               # Mongoose Policy schema (MongoDB)
│   ├── seeds/                 # postgres.seed.ts + mongo.seed.ts + run-seed.ts
│   └── data-source.ts         # TypeORM DataSource for CLI
└── modules/
    ├── auth/                  # Login, refresh, logout, JWT strategies
    ├── abac/                  # ABAC engine + policy CRUD
    ├── branches/
    ├── departments/
    ├── users/
    ├── roles/
    ├── permissions/
    ├── leads/                 # Full RBAC + ABAC demonstration module
    └── pipeline/              # Stage management + lead movement history
```

---

## Roadmap

- [ ] Swagger / OpenAPI documentation
- [ ] Unit and e2e test coverage
- [ ] Rate limiting (throttler guard)
- [ ] Audit log module (track who changed what)
- [ ] ABAC policy dry-run / simulation endpoint
- [ ] Redis-backed refresh token store
- [ ] Docker + docker-compose setup
- [ ] CI/CD pipeline (GitHub Actions)

---

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

---

## License

[MIT](./LICENSE)
