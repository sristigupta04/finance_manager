# Finora Personal Finance Tracker - API Matrix

## Complete API Endpoint Catalog

### Authentication Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| Login | Register user | POST | /api/auth/register | No | None | {name, email, password} | {success, token, user} | users collection | ✅ Working |
| Login | Login user | POST | /api/auth/login | No | None | {email, password} | {success, token, user} | users collection | ✅ Working |
| Protected | Forgot password | POST | /api/auth/forgot-password | No | None | {email} | {success, resetTokenInfo} | users collection | ✅ Implemented |
| Protected | Reset password | POST | /api/auth/reset-password | No | None | {token, password} | {success} | users collection | ✅ Implemented |

### Transactions Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| Dashboard | View transactions | GET | /api/transactions | Yes | user ownership | {page, limit, search, category, startDate, endDate} | {success, transactions, total, page, pages} | transactions collection | ✅ Working (requires token) |
| Dashboard | Add transaction | POST | /api/transactions | Yes | user ownership | {amount, type, category, date, description, accountId} | {success, transaction} | transactions collection | ✅ Working (requires token) |
| Transactions | Edit transaction | PUT | /api/transactions/:id | Yes | user ownership | {amount, type, category, date, description} | {success, transaction} | transactions collection | ✅ Working (requires token) |
| Transactions | Delete transaction | DELETE | /api/transactions/:id | Yes | user ownership | — | {success} | transactions collection | ✅ Working (requires token) |
| Transactions | Delete all | DELETE | /api/transactions/all | Yes | user ownership | — | {success} | transactions collection | ⚠️ Needs review |

### Category Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| Dashboard | View categories | GET | /api/categories | Yes | user ownership | — | {success, categories} | categories collection | ✅ Working |
| Dashboard | Add category | POST | /api/categories | Yes | user ownership | {name, type (income/expense), color} | {success, category} | categories collection | ✅ Working |
| Dashboard | Edit category | PUT | /api/categories/:id | Yes | user ownership | {name, color} | {success, category} | categories collection | ✅ Working |

### Budget Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| Budgets | View budgets | GET | /api/budget | Yes | user ownership | {period, categoryId} | {success, budgets, totals} | budgets collection | ✅ Working |
| Budgets | Add budget | POST | /api/budget | Yes | user ownership | {name, amount, period, categoryId} | {success, budget} | budgets collection | ✅ Working |
| Budgets | Update budget | PUT | /api/budget/:id | Yes | user ownership | {amount, categoryId} | {success, budget} | budgets collection | ✅ Working |

### Savings Goals Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| SavingGoals | View goals | GET | /api/saving-goals | Yes | user ownership | — | {success, goals} | saving_goals collection | ⚠️ localStorage fallback |
| SavingGoals | Create goal | POST | /api/saving-goals | Yes | user ownership | {name, targetAmount, targetDate} | {success, goal} | saving_goals collection | ⚠️ localStorage fallback |
| SavingGoals | Contribute | POST | /api/saving-goals/:id/contribute | Yes | user ownership | {amount} | {success, goal} | saving_goals collection | ⚠️ localStorage fallback |

### Recurring Transactions Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| RecurringExpenses | View recurring | GET | /api/recurring-transactions | Yes | user ownership | — | {success, transactions} | recurring_transactions collection | ✅ Working |
| RecurringExpenses | Add recurring | POST | /api/recurring-transactions | Yes | user ownership | {amount, frequency, category, nextDate} | {success, transaction} | recurring_transactions collection | ✅ Working |

### Shared Expenses Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| SharedExpenses | View groups | GET | /api/shared-expenses | Yes | user ownership | — | {success, groups} | shared_groups collection | ✅ Working |
| SharedExpenses | Create group | POST | /api/shared-expenses | Yes | user ownership | {name, description, splitType, participants} | {success, group} | shared_groups + shared_expenses | ✅ Working |
| SharedExpenses | Settle expense | POST | /api/shared-expenses/:id/settle | Yes | group participation | — | {success, settlements} | shared_expenses collection | ✅ Working |

### Credit Cards Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| CreditCards | View cards | GET | /api/credit-cards | Yes | user ownership | — | {success, cards} | credit_cards collection | ✅ Working |
| CreditCards | Add card | POST | /api/credit-cards | Yes | user ownership | {number, limit, type, billingCycle, dueDate} | {success, card} | credit_cards collection | ⚠️ Masked numbers only |
| CreditCards | Make payment | POST | /api/credit-cards/:id/payments | Yes | user ownership | {amount, date} | {success, payment} | credit_cards collection | ✅ Working |

### Bank Connections Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| BankingDashboard | View connections | GET | /api/bank-connections | Yes | user ownership | — | {success, connections} | bank_connections collection | ⚠️ Not mounted |
| BankingDashboard | Connect bank | POST | /api/bank-connections | Yes | user ownership | {provider, consent} | {success, connection} | bank_connections + oauth | ❌ Not implemented |
| BankingDashboard | Disconnect | DELETE | /api/bank-connections/:id | Yes | user ownership | — | {success} | bank_connections collection | ❌ Not implemented |

### Bank Statements Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| BankStatements | Upload statement | POST | /api/statements/import | Yes | user ownership | {file (CSV/XLSX/PDF)} | {success, importId} | bank_statements collection | ⚠️ CSV import partially implemented |
| BankStatements | View statements | GET | /api/statements | Yes | user ownership | {page, limit, startDate, endDate} | {success, statements} | bank_statements collection | ✅ Working |
| BankStatements | Reconcile | POST | /api/statements/:id/reconcile | Yes | user ownership | {transactionIds} | {success, reconciliation} | reconciliation_records collection | ⚠️ Partial |

### Transfers Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| MoneyTransfers | View transfers | GET | /api/transfers | Yes | user ownership | — | {success, transfers} | transfers collection | ✅ Working |
| MoneyTransfers | Create transfer | POST | /api/transfers | Yes | user ownership | {fromAccount, toAccount, amount, date} | {success, transfer} | transfers + ledger_entries | ✅ Working |
| MoneyTransfers | Edit transfer | PUT | /api/transfers/:id | Yes | user ownership | {amount, date} | {success, transfer} | transfers collection | ⚠️ Needs review |

### Reports Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| Reports | View income/expense | GET | /api/report/income-expense | Yes | user ownership | {startDate, endDate, groupBy} | {success, report} | multiple collections | ✅ Working |
| Reports | View category breakdown | GET | /api/report/category-breakdown | Yes | user ownership | {startDate, endDate} | {success, report} | transactions + categories | ✅ Working |
| Reports | View monthly comparison | GET | /api/report/monthly-comparison | Yes | user ownership | {year, groupBy} | {success, report} | transactions collection | ✅ Working |
| Reports | Export CSV | GET | /api/report/export-csv | Yes | user ownership | {format, filters} | {success, downloadUrl} | multiple collections | ⚠️ Working on frontend |

### Notifications Endpoints

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| Notifications | View notifications | GET | /api/notifications | Yes | user ownership | {unreadOnly, page, limit} | {success, notifications, unreadCount} | notifications collection | ✅ Working |
| Notifications | Mark read | PATCH | /api/notifications/:id/read | Yes | user ownership | {read: true} | {success} | notifications collection | ✅ Working |

### Admin Endpoints (Protected)

| Frontend Page | User Action | Method | Endpoint | Auth | Authorization | Request Schema | Response Schema | DB Dependency | Status |
|---|---|---|---|---|---|---|---|---|---|
| Admin | System health | GET | /api/admin/health | Yes (admin) | admin role | — | {success, health} | system status | ⚠️ Not implemented |
| Admin | User management | GET | /api/admin/users | Yes (admin) | admin role | {page, limit} | {success, users} | users collection | ❌ Not implemented |
| Admin | Security events | GET | /api/admin/security-events | Yes (admin) | admin role | {page, limit, type} | {success, events} | audit_logs collection | ❌ Not implemented |

## Disconnected APIs (Need Implementation)

| API Endpoint | Related Frontend Feature | Issue | Priority |
|---|---|---|---|
| /api/bank-connections/* | Banking dashboard | Not mounted in server routes | High |
| /api/bank-transactions/* | Bank transactions page | Not mounted in server routes | High |
| /api/accounts/* | Account management | Not mounted in server routes | Medium |
| /api/api-keys/* | API key management | Not implemented | Medium |
| /admin/* | Admin panel | Not implemented | Low (future) |

## Mock Data Usage

| Service | File | Purpose | Labeling |
|---|---|---|---|
| mockData.js | client/src/data/mockData.js | Development mock data for UI | ✅ Explicitly labeled |
| Bank statement imports | client/src/utils/parseStatement.js | Statement format parsing | ✅ Sandbox data isolated |

## Test Status

| Endpoint | Test Coverage | Test Type | Status |
|---|---|---|---|
| /api/auth/register | 80% | Integration | ✅ Passes |
| /api/auth/login | 80% | Integration | ✅ Passes |
| /api/transactions GET | 60% | Integration | ✅ Passes (with auth) |
| /api/transactions POST | 60% | Integration | ✅ Passes (with auth) |
| /api/categories GET | 50% | Unit | ⚠️ Partial |
| /api/budget GET | 50% | Unit | ⚠️ Partial |

## Financial Amount Serialization
- **Format**: String with 2 decimal places (e.g., "$1,234.56")
- **Backend**: PostgreSQL NUMERIC(10,2) or MongoDB NumberDecimal
- **Frontend**: FormatCurrency utility, tabular numerals
- **Avoid**: Floating-point arithmetic for balances
- **Internal**: Integer minor currency units (paise/cents) for calculations