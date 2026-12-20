# Finora — Personal Finance Manager

**Take control of your money. Track expenses, manage budgets, monitor savings, and understand your financial habits with Finora.**

🔗 **Live Demo:** https://webtrackerapp.netlify.app/login

## About the Project

Finora is a full-stack personal finance management application built to simplify everyday financial tracking. It helps users manage income, expenses, budgets, savings, recurring transactions, and shared expenses through one centralized platform.

The goal is to make personal financial management more organized, accessible, and insightful.

## Features

- **Dashboard:** Overview of personal financial activity.
- **Authentication:** Secure user registration and login.
- **Transactions:** Manage income and expenses.
- **Budget Management:** Create budgets and monitor spending.
- **Categories:** Organize financial transactions.
- **Recurring Transactions:** Track repeating payments.
- **Savings:** Manage savings goals.
- **Financial Reports:** Understand spending patterns.
- **Notifications:** Stay updated with financial activities.
- **Shared Expenses:** Manage expenses shared with others.
- **Banking Module:** Banking accounts, transactions, transfers, statements, credit cards, and reconciliation workflows.

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| Vite | Development and build |
| JavaScript | Application logic |
| Node.js | Backend runtime |
| Express.js | REST APIs |
| MongoDB | Database |
| CSS | Styling |

## Project Structure

```text
expense_tracker/
├── client/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── utils/
│       └── ...
├── backend/
│   ├── routes/
│   ├── models/
│   ├── controllers/
│   └── ...
└── README.md
```

## Installation & Setup

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd expense_tracker
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Install frontend dependencies

```bash
cd ../client
npm install
```

### 4. Configure environment variables

Create the required `.env` files and configure your MongoDB connection and authentication secrets according to the existing backend configuration.

Never commit private credentials.

### 5. Start the backend

```bash
cd backend
npm run dev
```

### 6. Start the frontend

Open another terminal:

```bash
cd client
npm run dev
```

## Live Application

Explore Finora:

https://webtrackerapp.netlify.app/login

## Author

**Sristi Gupta**

Full Stack Developer

---

*Finora — Your finances, organized in one place.*
