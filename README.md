# Teacher Audit System

Hệ thống audit video dạy học với 4 audit type: **ONBOARD**, **HOTCASE**, **WEEKLY**, **ABBA**.

## 🏗️ Architecture

```
TeacherAuditSystem/
├── server/          # Express + Prisma + SQLite
│   ├── src/
│   │   ├── routes/      # API endpoints
│   │   ├── services/    # Business logic
│   │   └── middleware/  # Auth, validation
│   └── prisma/          # Schema + migrations + seed
├── web/             # Next.js + Tailwind (App Router)
│   ├── src/
│   │   ├── app/         # App Router pages
│   │   ├── components/  # React components
│   │   └── lib/         # Utilities
└── package.json     # Root monorepo scripts
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Install all dependencies
npm install

# Setup database (migrate + seed)
npm run db:reset

# Start development servers
npm run dev
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start both server (port 3001) and web (port 3000) |
| `npm run db:reset` | Drop DB, migrate, and seed data |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed database with sample data |

### Access
- **Web UI**: http://localhost:3000
- **API Server**: http://localhost:3001
- **API Health**: http://localhost:3001/api/health

## 📊 Audit Types

| Type | Sample Rate | Retrain Threshold | Terminate Threshold |
|------|-------------|-------------------|---------------------|
| ONBOARD | 100% | < 3.0 | < 2.29 |
| HOTCASE | 100% | 2.5 - 3.0 | < 2.5 |
| WEEKLY | 10% | 2.5 - 3.0 | < 2.5 |
| ABBA | 1/month | N/A | < 2.29 |

## 🔧 API Endpoints

### Health & Admin
- `GET /api/health` - Health check
- `GET /api/me?userCode=...` - Get current user info
- `POST /api/admin/db-reset` - Reset database (dev only)

### Selection
- `POST /api/selection-runs` - Create selection run with candidates
- `GET /api/selection-runs/:id` - Get run details

### Audit Cases
- `GET /api/audit-cases` - List cases (filter by type, status, teacher)
- `GET /api/audit-cases/:id` - Get case details
- `POST /api/audit-cases/:id/assign` - Assign auditor
- `POST /api/audit-cases/:id/score` - Submit scores
- `POST /api/audit-cases/:id/send-notification` - Send notification
- `POST /api/audit-cases/:id/timestamp-comments` - Add video comments
- `POST /api/audit-cases/:id/feedback` - Create feedback
- `POST /api/audit-cases/:id/adjustment-request` - Request score adjustment

### Feature Snapshots
- `POST /api/ulc/:id/compute-snapshot` - Compute feature snapshot
- `GET /api/ulc/:id/snapshots` - List snapshots

## 🌱 Seed Data

The seed script creates:
- 10 users (1 Admin, 3 Auditors, 1 OPS, 5 Teachers)
- 5 classes with 25-35 sessions
- Video parts for each session
- Feature snapshots
- Sample audit cases with assignments, scores, comments
- Rubric with 8 criteria

## 📝 License

MIT
