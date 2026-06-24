# TeamSync Web App

## Overview

Next.js-based web application for project and task management. Connects to the NestJS backend via REST API.

### Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Form Handling**: React Hook Form + Zod
- **State Management**: Zustand (auth) + React Query (server state)
- **HTTP Client**: Axios

## Architecture Decisions

### 1. Next.js App Router (not Pages Router)

- **Why**: App Router is the future of Next.js, better for layouts and streaming
- **Trade-off**: Slightly newer, but well-documented

### 2. JWT Storage: HTTP-Only Cookies

```
Login Flow:
1. User enters credentials
2. Client sends POST /auth/login
3. Backend sets httpOnly cookie with JWT
4. Browser automatically includes cookie on future requests
5. JavaScript cannot access the token (XSS protection)

Alternative: localStorage
- Pros: Simpler setup
- Cons: Vulnerable to XSS attacks

We chose httpOnly cookies because security > convenience in production.
```

### 3. React Query for Server State

- Handles caching, invalidation, and background sync
- Automatic stale-while-revalidate
- Easier than Context API for async data

### 4. Zustand for Client State

- Minimal auth state (user, isAuthenticated)
- Very lightweight, no Redux boilerplate
- Good TypeScript support

### 5. Responsive Design System

```
Breakpoints:
- Mobile: 375px (iPhone SE)
- Tablet: 768px (iPad)
- Desktop: 1280px (macOS/Windows)

Layout:
- Mobile: Full-width, collapsed sidebar (drawer)
- Tablet: Sidebar visible, collapsible
- Desktop: Always-visible sidebar

Implemented via Tailwind's responsive prefixes: tablet:, desktop:
```

## Directory Structure

```
src/
├── app/                    # Next.js pages (App Router)
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home (redirect)
│   ├── globals.css        # Global styles
│   ├── login/             # Login page
│   ├── register/          # Register page
│   └── dashboard/         # Protected dashboard
│       └── tasks/         # Task detail pages
├── components/            # React components
│   ├── Providers.tsx      # QueryClientProvider
│   ├── MainLayout.tsx     # Dashboard layout with sidebar
│   ├── LoginForm.tsx      # Login form
│   └── RegisterForm.tsx   # Register form
├── hooks/
│   └── use-auth.ts        # Auth hook with protection
├── lib/
│   ├── api-client.ts      # Axios instance + interceptors
│   └── auth-store.ts      # Zustand auth store
└── types/                 # Shared TypeScript types (future)
```

## Key Features

### 1. Protected Routes

```typescript
// Dashboard page uses useRequireAuth()
// Automatically redirects to /login if not authenticated
export default function DashboardPage() {
  useRequireAuth();
  // ... page content
}
```

### 2. Automatic Token Refresh

Axios interceptor on 401 response:
```typescript
if (401) {
  POST /auth/refresh
  Retry original request
}
```

### 3. Form Validation

React Hook Form + Zod for type-safe validation:
```typescript
const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const { register, handleSubmit } = useForm({
  resolver: zodResolver(schema),
});
```

### 4. Error Handling

- Global error UI for network failures
- Validation errors displayed inline
- Toast notifications (could be added)

## Setup

```bash
npm install
npm run dev
# Open http://localhost:3000
```

## API Integration

### Login

```
POST /auth/login
{
  "email": "user@example.com",
  "password": "Password@123"
}

Response:
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": { "id", "email", "name", "role" }
}

Cookie set: Authorization=eyJhbGc... (httpOnly, SameSite=Strict)
```

### Get Projects

```
GET /projects
Header: Cookie: Authorization=...

Response:
[
  {
    "id": "proj-1",
    "name": "Website Redesign",
    "description": "...",
    "_count": { "tasks": 5, "members": 3 }
  }
]
```

### Get Tasks for Project

```
GET /tasks/project/:projectId?status=TODO&priority=HIGH&page=1&limit=10
Header: Cookie: Authorization=...

Response:
{
  "data": [ ... ],
  "pagination": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 }
}
```

## Testing

```bash
npm run lint        # ESLint
npm run type-check  # TypeScript check
```

## Deployment

### Local Development

```bash
npm run dev
```

### Production Build

```bash
npm run build
npm start
```

### AWS Deployment (S3 + CloudFront)

See `ARCHITECTURE.md` for details.

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

Mobile browsers:
- iOS Safari 14+
- Chrome Android 90+
