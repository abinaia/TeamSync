# TeamSync Documentation Navigation

## 📍 Where to Start

**New to this project?** Start here:

1. **[README.md](README.md)** — Overview (5 min read)
   - Quick start for all 3 services
   - Tech stack summary
   - Key features at a glance

2. **[IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)** — Complete delivery (15 min read)
   - What's been built
   - How to run everything locally
   - Architecture decisions explained
   - Testing & security checklist

3. **Run locally** — Get hands-on (10 min setup)
   ```bash
   cd apps/backend && docker compose up
   cd apps/web && npm install && npm run dev
   cd apps/mobile && npm install && npm start
   ```

---

## 🔍 Finding Specific Information

### "How does the backend work?"
→ **[apps/backend/README.md](apps/backend/README.md)**
- API endpoint list
- JWT authentication flow
- RBAC implementation
- Database connection

### "What's the web app architecture?"
→ **[apps/web/README.md](apps/web/README.md)**
- Next.js App Router rationale
- React Query + Zustand state management
- Responsive design breakpoints
- Form validation approach

### "How does mobile offline mode work?"
→ **[apps/mobile/README.md](apps/mobile/README.md)**
- SecureStore for token storage
- SQLite offline cache
- Pull-to-refresh sync
- Push notifications setup

### "How does the database scale?"
→ **[docs/DATABASE.md](docs/DATABASE.md)**
- Entity-Relationship Diagram (ERD)
- Composite index strategy
- Performance analysis (1M+ rows)
- Query optimization examples

### "What's the production deployment plan?"
→ **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**
- AWS infrastructure (ECS, RDS, CloudFront)
- CI/CD pipeline (GitHub Actions)
- Scaling strategy
- Cost estimation (~$440/month)

### "How do I run tests?"
→ **[apps/backend/README.md](apps/backend/README.md)** (Testing section)
```bash
cd apps/backend
npm test
```

### "Where's the design system?"
→ **[apps/web/README.md](apps/web/README.md)** (Tailwind section)
- Colors, typography, spacing
- Responsive breakpoints
- Design token values

### "What security measures are in place?"
→ **[IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)** (Security Checklist section)
- Password hashing (bcrypt)
- Token storage (secure locations)
- Input validation (DTOs)
- RBAC enforcement

---

## 📚 Document Reference

| Document | Length | Purpose |
|----------|--------|---------|
| **README.md** | 5 min | Quick overview |
| **IMPLEMENTATION_SUMMARY.md** | 15 min | Complete delivery |
| **TEAMSYNC.md** | 20 min | Full requirements coverage |
| **SUBMISSION_CHECKLIST.md** | 10 min | Pre-submission review |
| **docs/DATABASE.md** | 10 min | Data layer deep-dive |
| **docs/ARCHITECTURE.md** | 15 min | Cloud deployment strategy |
| **apps/backend/README.md** | 8 min | Backend specifics |
| **apps/web/README.md** | 8 min | Web app specifics |
| **apps/mobile/README.md** | 8 min | Mobile app specifics |

---

## 🚀 Quick Reference: Commands

### Run Everything Locally

```bash
# Terminal 1: Backend + Database
cd apps/backend
docker compose up

# Terminal 2: Web App
cd apps/web
npm install
npm run dev

# Terminal 3: Mobile App
cd apps/mobile
npm install
npm start
```

### Test Accounts

```
Manager (full access):
  Email: manager@teamsync.local
  Password: Manager@123

Member (limited access):
  Email: alice@teamsync.local
  Password: Member@123

Admin (all access):
  Email: admin@teamsync.local
  Password: Admin@123
```

### API Access

- **Swagger UI**: http://localhost:3001/api/docs
- **Web App**: http://localhost:3000
- **Mobile**: Scan QR from `npm start`

### Run Tests

```bash
cd apps/backend
npm test
```

---

## 🎯 Key Decision Highlights

| Question | Answer | Why | See Also |
|----------|--------|-----|----------|
| Backend framework? | NestJS | Production-grade, built-in patterns | [Backend README](apps/backend/README.md) |
| Database? | PostgreSQL + Prisma | Type-safe, migrations, powerful | [DATABASE.md](docs/DATABASE.md) |
| Web framework? | Next.js 14 (App Router) | Modern, SSR, built-in optimizations | [Web README](apps/web/README.md) |
| State management? | Zustand + React Query | Minimal, efficient, practical | [Web README](apps/web/README.md) |
| Mobile framework? | React Native (Expo) | Single codebase, simpler setup | [Mobile README](apps/mobile/README.md) |
| Token storage (web)? | HTTP-only cookies | XSS protection | [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) |
| Token storage (mobile)? | SecureStore | OS-level encryption | [Mobile README](apps/mobile/README.md) |
| DB optimization? | Composite index | Query 1M rows in <100ms | [DATABASE.md](docs/DATABASE.md) |
| Deployment (prod)? | ECS Fargate + RDS | Persistent connections, managed DB | [ARCHITECTURE.md](docs/ARCHITECTURE.md) |

---

## ✅ Quality Checklist

Before submitting, verify:

- [ ] Backend runs: `docker compose up` in apps/backend
- [ ] Web runs: `npm run dev` in apps/web
- [ ] Mobile runs: `npm start` in apps/mobile
- [ ] Can login with test accounts
- [ ] API docs visible at /api/docs
- [ ] Tests pass: `npm test` in apps/backend
- [ ] No console errors in browser/mobile app
- [ ] Database seeded (see Swagger)
- [ ] README files are clear
- [ ] Video walkthrough recorded

See **[SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md)** for full pre-submission review.

---

## 🆘 Troubleshooting

**Backend won't start?**
→ Check: Do you have Docker/Docker Compose installed?
→ See: [Backend README](apps/backend/README.md) Prerequisites section

**Web app won't load?**
→ Check: Is backend running? (needed for /api/docs)
→ See: [Web README](apps/web/README.md) Setup section

**Mobile crashes?**
→ Check: Is Node version 18+?
→ See: [Mobile README](apps/mobile/README.md) Setup section

**Tests failing?**
→ See: [Backend README](apps/backend/README.md) Testing section

**Database connection error?**
→ See: [DATABASE.md](docs/DATABASE.md) Setup section

---

## 📞 Questions?

Most questions are answered in these docs:

1. **About backend?** → [Backend README](apps/backend/README.md)
2. **About web?** → [Web README](apps/web/README.md)
3. **About mobile?** → [Mobile README](apps/mobile/README.md)
4. **About databases?** → [DATABASE.md](docs/DATABASE.md)
5. **About deployment?** → [ARCHITECTURE.md](docs/ARCHITECTURE.md)
6. **About decisions?** → [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)

---

**Last Updated**: June 2026  
**Status**: ✅ Complete and ready for submission
