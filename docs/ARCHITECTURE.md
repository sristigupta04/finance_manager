# Finora Personal Finance Tracker - Architecture Documentation

## Technology Stack

### Frontend Architecture
- **Framework**: React 18+ with TypeScript (migration path from JavaScript)
- **Build Tool**: Vite 5+ for fast development and production builds
- **Styling**: Tailwind CSS 3+ with custom design system
- **Routing**: React Router v7
- **State Management**: 
  - Auth state: React Context (Authcontext)
  - Global state: TanStack Query (for data fetching), Zustand (for UI state)
- **Charts**: Recharts for financial charts
- **3D**: Three.js + React Three Fiber + Drei (optional visualizations)
- **Forms**: React Hook Form + Zod validation
- **Notifications**: Sonner or centralized toast solution
- **Icons**: Lucide React
- **Date utilities**: date-fns or similar

### Backend Architecture
- **Runtime**: Node.js (LTS) with Express
- **Language**: TypeScript migration in progress (currently JavaScript)
- **ORM**: Prisma (installed but not yet configured with PostgreSQL)
- **Database**: MongoDB (current) → PostgreSQL (target)
- **Authentication**: JWT with bcrypt password hashing
- **Email**: Nodemailer with development testing service
- **CORS**: Explicit origin configuration for localhost:5175
- **Rate Limiting**: Not yet implemented (Redis + BullMQ planned)
- **Error Handling**: Centralized error handler middleware
- **Logging**: Pino structured logging (planned)

### Database Architecture

#### Current (MongoDB)
- **Users collection**: user data, email, password hash, role, settings
- **Transactions collection**: amount, type, category, date, description, user reference
- **Categories collection**: name, type (income/expense), user reference
- **Budgets collection**: amount, period, category reference, user reference
- **SavingsGoals collection**: target amount, target date, current amount, user reference (localStorage fallback)
- **RecurringTransactions**: amount, frequency, next date, user reference
- **SharedGroups**: name, description, user references
- **SharedExpenses**: amount, split type, participants, settlement status
- **CreditCards**: limit, balance, billing cycle, due date
- **BankAccounts**: institution, masked number, connection status
- **Notifications**: type, message, read status, user reference
- **AuditLogs**: action, timestamp, user reference, IP address

#### Target (PostgreSQL with Prisma)
- **Users**: id, name, email, password, role, emailVerified, createdAt
- **UserProfiles**: id, userId (PK→Users), picture, currency, timezone, preferences JSONB
- **Sessions**: id, userId (FK), token, expiresAt, deviceInfo, createdAt
- **RefreshTokens**: id, userId (FK), tokenHash, expiresAt, createdAt
- **FinancialTransactions**: id, userId (FK), amount (Numeric), type, category, date, description, status, currency
- **LedgerEntries**: id, transactionId (FK), amount (Numeric), type (debit/credit), account, createdAt
- **Categories**: id, name, type, color, userId (FK), parentId (self-FK for subcategories)
- **Budgets**: id, name, amount (Numeric), period, categoryId (FK), userId (FK), spent (Numeric), resetDate
- **SavingGoals**: id, userId (FK), name, targetAmount (Numeric), currentAmount (Numeric), targetDate, isCompleted
- **RecurringTransactions**: id, userId (FK), amount (Numeric), frequency, category, nextRun, isActive, lastRun
- **BankConnections**: id, userId (FK), provider, providerAccountId, status, lastSync, consentGiven
- **BankStatements**: id, connectionId (FK), fileName, importStatus, processedCount
- **ReconciliationRecords**: id, transactionId (FK), status, matchedId, notes, createdAt
- **APIKeys**: id, userId (FK), keyHash, permissions, expiresAt, lastUsedAt, createdAt
- **Notifications**: id, userId (FK), type, title, message, read, createdAt, link
- **AuditLogs**: id, userId (FK), action, entityType, entityId, oldValue, newValue, ip, userAgent, createdAt

### API Architecture
- **Versioned APIs**: `/api/v1/` under development; current routes at `/api/`
- **Domain endpoints**:
  - `/api/auth` - Registration, login, password recovery, verification
  - `/api/users` - Profile management, settings
  - `/api/transactions` - CRUD operations, filtering, search, export
  - `/api/categories` - Category management
  - `/api/budgets` - Budget creation, tracking, alerts
  - `/api/savings-goals` - Goal creation, contributions, progress
  - `/api/recurring-transactions` - Subscription management
  - `/api/shared-expenses` - Group expenses, settlements
  - `/api/credit-cards` - Card management, payments
  - `/api/bank-connections` - Provider connections, consents
  - `/api/statements` - Statement import, reconciliation
  - `/api/transfers` - Internal transfers between accounts
  - `/api/reports` - Financial reports, exports
  - `/api/analytics` - Spending insights, forecasts
  - `/api/notifications` - Notification management
  - `/api/admin` - Administrative functions

### Authentication Flow
1. **Registration**: POST /api/auth/register → validates → creates pending account → sends verification email → user verifies → establishes session
2. **Login**: POST /api/auth/login → validates credentials → returns JWT → stored in localStorage (consider HttpOnly cookie)
3. **Session**: Bearer token in Authorization header → auth middleware verifies JWT → attaches req.user → protected routes
4. **Logout**: Clear token from localStorage → invalidate server session
5. **Refresh**: Short-lived access tokens + refresh token rotation (planned)

### Security Architecture
- **Helmet middleware**: Security headers
- **CORS**: Explicit trusted origins only
- **Input validation**: Zod schema validation on all endpoints
- **Rate limiting**: Redis-backed (planned)
- **Login throttling**: Not yet implemented
- **CSRF protection**: SameSite cookie configuration (planned)
- **SQL/NoSQL injection**: Mongoose/Prisma parameterized queries
- **File upload validation**: MIME type + signature verification (planned)
- **Password hashing**: bcrypt with appropriate rounds (currently configured)
- **Sensitive data redaction**: Pino logger configuration
- **Audit logs**: All state changes recorded

### UI/UX Architecture
- **Design System**: Custom palette with light/dark themes
- **Typography**: Inter/Geist/Manrope with tabular numerals
- **Color Palette**:
  - Deep midnight: #0B1220
  - Electric indigo: #6366F1
  - Emerald: #10B981
  - Ice white: #F8FAFC
  - Muted slate: #64748B
- **Responsive Breakpoints**: 360px, 768px, 1024px, 1440px
- **Accessibility**: WCAG 2.2 AA target
- **Motion**: Framer Motion for micro-interactions
- **Skeleton loaders**: Throughout the application

### Three.js Architecture (Optional)
- Interactive 3D credit cards (metallic/frosted materials)
- Financial Universe overview (accounts, goals, budgets)
- Savings progress visualizations
- Lazy-load Three.js to avoid bundle bloat
- Respect reduced-motion preferences
- Accessible HTML fallbacks

### Infrastructure Architecture
- **Docker**: Multi-stage Dockerfiles for frontend, backend, worker
- **Docker Compose**: dev environment with all services
- **Reverse Proxy**: Nginx
- **Health Endpoints**: /health/live and /health/ready
- **Monitoring**: Prometheus + Grafana (planned)
- **Error Tracking**: Sentry integration (planned)
- **Secret Management**: External secret service (planned)

### Data Flow
```
Frontend (React) → Axios API → Express Routes → Controllers → Services → Prisma/Mongoose → PostgreSQL/MongoDB
                                                     ↑
                                             Error handling
```

### Migration Path: MongoDB → PostgreSQL
1. Design Prisma schemas (completed in docs)
2. Create migration scripts with dry-run mode
3. Map existing MongoDB IDs to PostgreSQL records
4. Run migration with data validation
5. Verify financial balance accuracy
6. Update backend to use Prisma instead of Mongoose
7. Update frontend types to match new schema
8. Rollback strategy documented and tested

### Component Hierarchy
```
App.jsx
├── AuthProvider
│   ├── useAuth()
│   └── Session management
├── Routes (React Router)
│   ├── PublicRoutes (Login, Register, Auth pages)
│   └── ProtectedRoutes (Dashboard, Transactions, etc.)
│       └── ProtectedLayout
│           ├── AppLayout (sidebar/navbar)
│           │   ├── Navbar
│           │   └── Sidebar
│           ├── Dashboard
│           ├── Transactions
│           ├── Budgets
│           ├── SavingGoals
│           ├── RecurringExpenses
│           ├── SharedExpenses
│           ├── BankingDashboard
│           │   ├── BankAccounts
│           │   ├── BankTransactions
│           │   ├── CreditCards
│           │   ├── Statements
│           │   └── MoneyTransfers
│           ├── Reports
│           ├── Profile
│           └── Settings
│               ├── ProfileSettings
│               ├── AppearanceSettings
│               ├── SecuritySettings
│               └── BankingConsent
├── Error boundaries
└── NotFound route
```

### API Contract Summary
- **Base URL**: http://localhost:5000/api (development)
- **Response format**: { success: boolean, message?: string, data?: any }
- **Error format**: { success: false, message: string, errors?: object }
- **Pagination**: page, limit parameters (planned)
- **Filtering**: query parameters for category, date range, etc.
- **Sorting**: sortBy, sortOrder parameters