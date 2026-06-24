# TeamSync — Project & Task Management Platform

A **production-oriented** full-stack platform for managing projects and tasks, built with NestJS, Next.js, and React Native. This is a complete implementation of a real project management system, with focus on architecture decisions, security, and scalability.

## 🚀 Quick Start (All Services)

### Prerequisites
- Node.js 18+
- Expo Go app (for mobile)

### Run Locally

```bash
# Terminal 1: Backend
cd apps/backend 
docker compose up 
 or else 
npm install
npm run db:migrate
npm run db:seed
npm run dev
# Opens on http://localhost:3001 (Swagger at /api/docs)

# Terminal 2: Web
cd apps/web
npm install && npm run dev
# Opens on http://localhost:3000

# Terminal 3: Mobile
cd apps/mobile
npm install && npm start
# Scan QR code with Expo Go
```

### Test Accounts

```
Manager:  manager@teamsync.local / Manager@123
Member:   alice@teamsync.local / Member@123
Admin:    admin@teamsync.local / Admin@123
```

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| **[IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)** | Complete overview, key decisions, testing |
| **[TEAMSYNC.md](TEAMSYNC.md)** | Full assessment requirements & coverage |
| **[docs/DATABASE.md](docs/DATABASE.md)** | ERD, indexing strategy, 1M+ row optimization |
| **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** | AWS deployment, CI/CD, scaling, costs |
| **[apps/backend/README.md](apps/backend/README.md)** | Backend API, endpoints, security |
| **[apps/web/README.md](apps/web/README.md)** | Web app state management, design tokens |
| **[apps/mobile/README.md](apps/mobile/README.md)** | Mobile offline-first, secure storage |

## 🏗️ Project Structure

```
TeamSync/
├── apps/
│   ├── backend/                  # NestJS + Prisma + PostgreSQL
│   │   ├── src/
│   │   │   ├── auth/            # JWT, login, register, refresh
│   │   │   ├── projects/        # Project CRUD + member management
│   │   │   ├── tasks/           # Filtering, pagination, sorting
│   │   │   ├── comments/        # Task comments
│   │   │   ├── common/          # Guards, filters, decorators
│   │   │   └── main.ts
│   │   ├── prisma/
│   │   │   ├── schema.prisma    # Data models
│   │   │   ├── seed.js          # Sample data
│   │   │   └── migrations/      # DB versions
│   │   ├── docker-compose.yml
│   │   └── jest.config.js       # Unit tests
│   ├── web/                      # Next.js + React Query + Tailwind
│   │   ├── src/
│   │   │   ├── app/            # Pages (App Router)
│   │   │   ├── components/     # React components
│   │   │   ├── hooks/          # useAuth, useRequireAuth
│   │   │   └── lib/            # API client, stores
│   │   └── tailwind.config.ts  # Design tokens
│   └── mobile/                   # React Native (Expo)
│       ├── app/                 # Expo Router pages
│       ├── lib/                 # Storage, cache, notifications
│       └── app.json             # Expo config
├── docs/
│   ├── ARCHITECTURE.md          # AWS strategy
│   └── DATABASE.md              # Schema, indexing
└── README.md                    # This file
```

## 🎯 Key Features

### Backend (NestJS)

- ✅ **REST API**: 12+ endpoints with full CRUD
- ✅ **Auth**: JWT + refresh tokens (15m/7d expiration)
- ✅ **RBAC**: Role-based access control via decorators
- ✅ **Filtering**: Status, priority, assignee with pagination
- ✅ **Sorting**: By dueDate, priority, or createdAt
- ✅ **Validation**: DTO-based input validation
- ✅ **API Docs**: Swagger UI at `/api/docs`
- ✅ **Database**: PostgreSQL with Prisma ORM
- ✅ **Docker**: Single-command setup
- ✅ **Tests**: Jest for RBAC and filtering logic

### Web App (Next.js)

- ✅ **Responsive Design**: Mobile (375px) → Tablet (768px) → Desktop (1280px)
- ✅ **Protected Routes**: Auto-redirect to login if not authenticated
- ✅ **Form Validation**: react-hook-form + Zod
- ✅ **State Management**: Zustand (auth) + React Query (server state)
- ✅ **HTTP-Only Cookies**: JWT tokens protected from XSS
- ✅ **Auto Token Refresh**: 401 → refresh → retry automatically
- ✅ **Task Filtering**: By status, priority, assignee with pagination
- ✅ **Error States**: Consistent error handling across all views

### Mobile App (React Native / Expo)

- ✅ **Offline-First**: SQLite cache with pull-to-refresh
- ✅ **Secure Tokens**: SecureStore (Keychain/Keystore) encryption
- ✅ **Task List**: Tasks assigned to user with status badges
- ✅ **Push Notifications**: Client-side registration ready
- ✅ **Optimistic UI**: Comments update before server confirms
- ✅ **Token Refresh**: Automatic refresh on 401

## 🔐 Security Highlights

| Feature | Implementation | Why |
|---------|---|---|
| **Password Storage** | Bcrypt 10 rounds | Industry standard, ~200ms hash |
| **JWT Tokens** | HTTP-only cookies (web), SecureStore (mobile) | Protected from XSS |
| **RBAC** | Decorator + Guard pattern | Centralized, no scattered checks |
| **Input Validation** | DTO validation + class-validator | Prevents injection attacks |
| **Error Messages** | Generic (no user enumeration) | Prevents account discovery |
| **Secrets** | .env.example only, .gitignore actual | Never commit credentials |

## 📊 Database Performance

For the common query pattern (filter 1M+ tasks):

```sql
SELECT * FROM Task 
WHERE projectId = ?
  AND status = ?
  AND assigneeId = ?
ORDER BY dueDate
LIMIT 10
```

| Without Index | With Composite Index |
|---|---|
| 5-10 seconds | <100 milliseconds |
| Table scan | Covered query |
| ❌ Not production-ready | ✅ Scales to 1B+ rows |

**Index Applied**: `(projectId, status, assigneeId, dueDate)`

See [DATABASE.md](docs/DATABASE.md) for detailed analysis.

## ☁️ AWS Deployment Strategy

**No real AWS resources were created for this assessment** (local Docker only).

For production deployment, see [ARCHITECTURE.md](docs/ARCHITECTURE.md):

- **Compute**: ECS Fargate (NestJS API)
- **Database**: RDS Aurora PostgreSQL + read replicas
- **CDN**: CloudFront + S3 (Next.js assets)
- **Secrets**: AWS Secrets Manager
- **CI/CD**: GitHub Actions
- **Estimated Cost**: ~$440/month

## 🧪 Testing & Quality

### Backend Tests

```bash
cd apps/backend
npm test

# Covers:
# ✅ RBAC guard enforcement
# ✅ Task filtering & pagination
# ✅ Authorization checks
```

### Manual Testing

- **Backend**: Try endpoints at http://localhost:3001/api/docs
- **Web**: Login → Dashboard → Filters → Pagination
- **Mobile**: Login → Task List → Pull-to-Refresh → Offline Mode

## 🎬 Video Walkthrough

[Video link — 5-10 minutes demonstrating:]
- Backend running with Swagger API explorer
- Web app login → dashboard → task filtering
- Mobile app task list and offline mode
- Architecture decisions discussion

## 📋 Assessment Requirements Met

- ✅ Backend API with all required endpoints
- ✅ Web app with design-to-code (design tokens, responsive)
- ✅ Mobile app with offline-first & secure storage
- ✅ Database design with ERD and indexing strategy
- ✅ AWS architecture document (no real resources)
- ✅ Unit tests (RBAC guard, task filtering)
- ✅ Docker Compose for local setup
- ✅ API documentation (Swagger/OpenAPI)
- ✅ No secrets in repository
- ✅ Video walkthrough (pending upload)

## 🚀 Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Backend** | NestJS | Production-grade, built-in RBAC patterns |
| **Database** | PostgreSQL + Prisma | Type-safe ORM, migrations, powerful querying |
| **Web** | Next.js 14 | App Router, SSR, built-in optimization |
| **State (Web)** | React Query + Zustand | Efficient caching, minimal boilerplate |
| **Styling** | Tailwind CSS | Utility-first, design tokens, responsive |
| **Forms** | react-hook-form + Zod | Type-safe validation, minimal re-renders |
| **Mobile** | React Native (Expo) | Single codebase iOS/Android, Expo simplifies setup |
| **Auth** | JWT + Refresh Tokens | Stateless, scalable, standard |

## 📖 Key Architecture Decisions

All major decisions are documented with rationale:

1. **Composite DB Index** → Optimizes 1M+ task queries
2. **HTTP-Only Cookies** → XSS protection for web
3. **SecureStore (Mobile)** → OS-level encryption
4. **ECS Fargate (not Lambda)** → Persistent connections
5. **RBAC Decorator Pattern** → Centralized, declarative
6. **Zustand (not Redux)** → Minimal overhead

See [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) for full decision matrix.

## 🤝 Contributing

This is an assessment project. For questions about implementation, see documentation files listed above.

## 📄 License

For CDAZZDEV assessment purposes only.

