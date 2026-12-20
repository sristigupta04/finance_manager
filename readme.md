
# 💎 Finora – Personal Finance Manager

<p align="center">
  <strong>Take Control of Your Money. Build a Better Financial Future.</strong>
</p>

<p align="center">
  A full-stack personal finance management application designed to help users track expenses, manage budgets, monitor savings, and organize their financial activities through a modern dashboard.
</p>

<p align="center">
  <a href="https://webtrackerapp.netlify.app/login">🚀 Live Demo</a>
</p>

---

## 🌟 About Finora

**Finora** is a personal finance management platform built to make everyday financial tracking easier, smarter, and more organized.

It provides a centralized place to manage income, expenses, budgets, savings, recurring transactions, and banking-related activities.

With a clean fintech-inspired interface and structured financial insights, Finora helps users understand their spending habits and maintain better control over their money.

## 🚀 Live Application

🌐 **Live Demo:**  
https://webtrackerapp.netlify.app/login

## ✨ Key Features

### 📊 Financial Dashboard
- Overview of financial activities.
- Income and expense summaries.
- Balance and financial insights.
- Visual representation of financial data.
- Track financial progress.

### 💳 Transaction Management
- Add and manage income and expenses.
- Organize transactions by categories.
- Search and filter transaction records.
- View transaction history.

### 🎯 Budget Management
- Create and manage budgets.
- Monitor spending against budget limits.
- Track category-wise expenses.
- Understand spending patterns.

### 💰 Savings Management
- Create savings goals.
- Monitor savings progress.
- Track financial targets.

### 🔄 Recurring Transactions
- Organize recurring financial activities.
- Manage scheduled income and expenses.

### 🏦 Banking Management
- Bank account management.
- Bank transaction organization.
- Credit card management.
- Statement-related workflows.
- Transfers and reconciliation features.

### 👥 Shared Expenses
- Organize shared financial expenses.
- Manage expense-sharing records.

### 🔐 Authentication & Security
- User registration and login.
- Protected application routes.
- JWT-based authentication.
- User-specific financial data.

### 📈 Reports & Analytics
- Financial summaries.
- Spending insights.
- Category-based analysis.
- Interactive charts and visualizations.

---

## 🛠️ Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- Tailwind CSS
- Recharts
- React Router

### Backend
- Node.js
- Express.js
- REST APIs
- JWT Authentication

### Database
- MongoDB
- Mongoose
- Prisma (where configured)

### Development & Deployment
- Git & GitHub
- Netlify
- Docker
- Docker Compose

---

## 📁 Project Structure

```text
finance_manager/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── utils/
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   └── server.js
│
├── docs/
├── deploy/
├── docker-compose.yml
├── netlify.toml
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/sristigupta04/finance_manager.git
cd finance_manager
```

### 2. Frontend Setup

```bash
cd client
npm install
```

Create a `.env` file inside the client directory and configure the required frontend environment variables.

Start the frontend:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd server
npm install
```

Create a `.env` file inside the server directory and configure your database connection, authentication secret, and other required environment variables.

Start the backend using the script configured in `server/package.json`:

```bash
npm run dev
```

### 4. Environment Variables

Configure the required environment variables according to your project configuration.

Example:

```env
# Backend
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

# Frontend
VITE_API_URL=http://localhost:5000
```

Never commit real credentials, API keys, database passwords, or JWT secrets to GitHub.

---

## 🖥️ Running the Application

Frontend:

```bash
cd client
npm run dev
```

Backend:

```bash
cd server
npm run dev
```

Open the local frontend URL displayed by Vite in your terminal.

---

## 🎨 Application Design

Finora follows a modern personal-finance dashboard approach with an emphasis on:

- Clean and organized layouts.
- Intuitive navigation.
- Financial data visualization.
- Consistent interface components.
- Easy-to-understand financial information.
- Responsive user experience.

---

## 🔮 Future Improvements

- Advanced financial analytics.
- More comprehensive banking integrations.
- Improved financial reporting.
- Automated financial insights.
- Enhanced statement reconciliation.
- Additional savings and budget-planning tools.

---

## 👩‍💻 Developer

**Sristi Gupta**

Full Stack Developer | MERN Stack Developer

GitHub: [@sristigupta04](https://github.com/sristigupta04)

---

## ⭐ Support

If you find Finora interesting, consider giving this repository a ⭐ on GitHub.

Your support and feedback are appreciated!

<p align="center">
  <strong>Finora – Make Every Financial Decision Count.</strong>
</p>
