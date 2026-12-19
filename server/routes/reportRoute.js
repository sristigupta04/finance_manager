
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth");

const {
  getDashboardReport,
  getCategoryReport,
  getMonthlyReport,
  exportReportCSV,
  exportReportPDF,
} = require("../controllers/reportController");

// All report routes require authentication
router.use(authMiddleware);

// GET /api/report
router.get("/", getDashboardReport);

// GET /api/report/category
router.get("/category", getCategoryReport);

// GET /api/report/monthly
router.get("/monthly", getMonthlyReport);

// GET /api/report/export/csv and /api/report/export/pdf
router.get("/export/csv", exportReportCSV);
router.get("/export/pdf", exportReportPDF);

module.exports = router;
