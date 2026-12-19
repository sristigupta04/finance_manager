
require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// Routes
const authRoutes = require("./routes/authRoute");
const transactionRoutes = require("./routes/transactionRoute");
const categoryRoutes = require("./routes/categoryRoute");
const budgetRoutes = require("./routes/budgetRoute");
const reportRoutes = require("./routes/reportRoute");
const notificationRoutes = require("./routes/notificationRoute");
const recurringTransactionRoutes = require("./routes/recurringTransactionRoute");
const sharedExpenseRoutes = require("./routes/sharedExpenseRoutes");
const savingRoutes = require("./routes/savingRoute");
const bankAccountRoutes = require("./routes/bankAccountRoute");
const bankTransactionRoutes = require("./routes/bankTransactionRoute");
const transferRoutes = require("./routes/transferRoute");
const creditCardRoutes = require("./routes/creditCardRoute");
const bankStatementRoutes = require("./routes/bankStatementRoute");
const reconciliationRoutes = require("./routes/reconciliationRoute");

const requestLogger = require("./middleware/requestLogger");
const { apiLimiter, authLimiter } = require("./middleware/rateLimit");
const { startRecurringScheduler } = require("./utlils/recurringScheduler");

// Initialize Express FIRST
const app = express();
const PORT = process.env.PORT || 5000;

app.disable("x-powered-by");

// Basic security headers
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// Request logging
app.use(requestLogger);

// CORS configuration

const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",

  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "http://localhost:5175",
  "http://127.0.0.1:5175",

  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean),
];


app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }

      console.error("Blocked CORS origin:", origin);
      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parsers
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Finora Personal Finance API Running",
  });
});

// Rate limiting for all API routes
app.use("/api/", apiLimiter);

// API routes
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/budget", budgetRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/recurring-transactions", recurringTransactionRoutes);
app.use("/api/shared-expenses", sharedExpenseRoutes);
app.use("/api/saving-goals", savingRoutes);
app.use("/api/bank-accounts", bankAccountRoutes);
app.use("/api/bank-transactions", bankTransactionRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/credit-cards", creditCardRoutes);
app.use("/api/bank-statements", bankStatementRoutes);
app.use("/api/reconciliation", reconciliationRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// Central error handler
app.use((err, req, res, next) => {
  console.error("API Error:", err.message);

  if (res.headersSent) {
    return next(err);
  }

  const status = err.status || err.statusCode || 500;

  res.status(status).json({
    success: false,
    message:
      status < 500 ? err.message : "Internal server error.",
  });
});

// Start server after database connection
async function startServer() {
  try {
    if (!process.env.MONGO_URL) {
      throw new Error("MONGO_URL is missing in server .env");
    }

    await mongoose.connect(process.env.MONGO_URL);

    console.log("MongoDB Connected");

    // Start the background worker that creates due recurring transactions.
    startRecurringScheduler();

    app.listen(PORT, () => {
      console.log(`Finora server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
