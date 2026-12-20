
const today = new Date();

today.setHours(12, 0, 0, 0);

const daysAgo = (days) => {
  const date = new Date(today);
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

export const mockUser = {
  _id: "demo-user-001",
  name: "Sristi Gupta",
  email: "sristi.demo@example.com",
  currency: "INR",
};

export const mockTransactions = [
  {
    _id: "txn-001",
    title: "Monthly Salary",
    category: "Salary",
    type: "income",
    amount: 45000,
    date: daysAgo(1),
    paymentMethod: "Bank Transfer",
    note: "Monthly salary",
  },
  {
    _id: "txn-002",
    title: "Apartment Rent",
    category: "Housing",
    type: "expense",
    amount: 9000,
    date: daysAgo(2),
    paymentMethod: "UPI",
    note: "Monthly rent",
  },
  {
    _id: "txn-003",
    title: "Grocery Shopping",
    category: "Groceries",
    type: "expense",
    amount: 1850,
    date: daysAgo(2),
    paymentMethod: "UPI",
    note: "Weekly essentials",
  },
  {
    _id: "txn-004",
    title: "Freelance Website",
    category: "Freelancing",
    type: "income",
    amount: 7500,
    date: daysAgo(3),
    paymentMethod: "Bank Transfer",
    note: "Website development payment",
  },
  {
    _id: "txn-005",
    title: "Internet Bill",
    category: "Bills",
    type: "expense",
    amount: 799,
    date: daysAgo(3),
    paymentMethod: "UPI",
    note: "Monthly broadband",
  },
  {
    _id: "txn-006",
    title: "College Transport",
    category: "Transport",
    type: "expense",
    amount: 650,
    date: daysAgo(4),
    paymentMethod: "UPI",
    note: "Travel expenses",
  },
  {
    _id: "txn-007",
    title: "Online Course",
    category: "Education",
    type: "expense",
    amount: 1499,
    date: daysAgo(5),
    paymentMethod: "Card",
    note: "Development course",
  },
  {
    _id: "txn-008",
    title: "Dinner",
    category: "Food",
    type: "expense",
    amount: 850,
    date: daysAgo(5),
    paymentMethod: "UPI",
    note: "Dinner with friends",
  },
  {
    _id: "txn-009",
    title: "Project Payment",
    category: "Freelancing",
    type: "income",
    amount: 3500,
    date: daysAgo(7),
    paymentMethod: "Bank Transfer",
    note: "Small freelance project",
  },
  {
    _id: "txn-010",
    title: "Mobile Recharge",
    category: "Bills",
    type: "expense",
    amount: 399,
    date: daysAgo(7),
    paymentMethod: "UPI",
    note: "Monthly recharge",
  },
  {
    _id: "txn-011",
    title: "Pharmacy",
    category: "Health",
    type: "expense",
    amount: 540,
    date: daysAgo(8),
    paymentMethod: "UPI",
    note: "Personal care",
  },
  {
    _id: "txn-012",
    title: "Clothing",
    category: "Shopping",
    type: "expense",
    amount: 2200,
    date: daysAgo(9),
    paymentMethod: "Card",
    note: "Clothing purchase",
  },
  {
    _id: "txn-013",
    title: "Electricity Bill",
    category: "Bills",
    type: "expense",
    amount: 1250,
    date: daysAgo(10),
    paymentMethod: "UPI",
    note: "Monthly electricity",
  },
  {
    _id: "txn-014",
    title: "Cashback Reward",
    category: "Other Income",
    type: "income",
    amount: 250,
    date: daysAgo(11),
    paymentMethod: "UPI",
    note: "Bank cashback",
  },
  {
    _id: "txn-015",
    title: "Cab Ride",
    category: "Transport",
    type: "expense",
    amount: 320,
    date: daysAgo(12),
    paymentMethod: "UPI",
    note: "Local travel",
  },
  {
    _id: "txn-016",
    title: "Movie Tickets",
    category: "Entertainment",
    type: "expense",
    amount: 600,
    date: daysAgo(13),
    paymentMethod: "UPI",
    note: "Weekend movie",
  },
  {
    _id: "txn-017",
    title: "Grocery Shopping",
    category: "Groceries",
    type: "expense",
    amount: 1450,
    date: daysAgo(14),
    paymentMethod: "UPI",
    note: "Household supplies",
  },
  {
    _id: "txn-018",
    title: "Freelance Maintenance",
    category: "Freelancing",
    type: "income",
    amount: 2800,
    date: daysAgo(15),
    paymentMethod: "Bank Transfer",
    note: "Website maintenance",
  },
  {
    _id: "txn-019",
    title: "Restaurant",
    category: "Food",
    type: "expense",
    amount: 720,
    date: daysAgo(17),
    paymentMethod: "UPI",
    note: "Lunch outing",
  },
  {
    _id: "txn-020",
    title: "Books and Stationery",
    category: "Education",
    type: "expense",
    amount: 950,
    date: daysAgo(18),
    paymentMethod: "UPI",
    note: "Study materials",
  },
  {
    _id: "txn-021",
    title: "Bus Pass",
    category: "Transport",
    type: "expense",
    amount: 500,
    date: daysAgo(20),
    paymentMethod: "UPI",
    note: "Local transport",
  },
  {
    _id: "txn-022",
    title: "Cloud Storage",
    category: "Subscriptions",
    type: "expense",
    amount: 199,
    date: daysAgo(21),
    paymentMethod: "Card",
    note: "Monthly subscription",
  },
  {
    _id: "txn-023",
    title: "Gift",
    category: "Shopping",
    type: "expense",
    amount: 1100,
    date: daysAgo(23),
    paymentMethod: "UPI",
    note: "Birthday gift",
  },
  {
    _id: "txn-024",
    title: "Tutoring Income",
    category: "Other Income",
    type: "income",
    amount: 2000,
    date: daysAgo(25),
    paymentMethod: "UPI",
    note: "Weekend tutoring",
  },
  {
    _id: "txn-025",
    title: "Medical Checkup",
    category: "Health",
    type: "expense",
    amount: 800,
    date: daysAgo(27),
    paymentMethod: "UPI",
    note: "Routine checkup",
  },
  {
    _id: "txn-026",
    title: "Household Supplies",
    category: "Shopping",
    type: "expense",
    amount: 1350,
    date: daysAgo(29),
    paymentMethod: "UPI",
    note: "Monthly essentials",
  },
];

const budgetMonth = today.getMonth() + 1;
const budgetYear = today.getFullYear();

export const mockBudgets = [
  {
    _id: "budget-001",
    category: "Groceries",
    budgetlimit: 5000,
    limit: 5000,
    spent: 3300,
    month: budgetMonth,
    year: budgetYear,
  },
  {
    _id: "budget-002",
    category: "Transport",
    budgetlimit: 2500,
    limit: 2500,
    spent: 1470,
    month: budgetMonth,
    year: budgetYear,
  },
  {
    _id: "budget-003",
    category: "Food",
    budgetlimit: 3000,
    limit: 3000,
    spent: 2450,
    month: budgetMonth,
    year: budgetYear,
  },
  {
    _id: "budget-004",
    category: "Shopping",
    budgetlimit: 4000,
    limit: 4000,
    spent: 4650,
    month: budgetMonth,
    year: budgetYear,
  },
  {
    _id: "budget-005",
    category: "Entertainment",
    budgetlimit: 2000,
    limit: 2000,
    spent: 600,
    month: budgetMonth,
    year: budgetYear,
  },
  {
    _id: "budget-006",
    category: "Bills",
    budgetlimit: 3000,
    limit: 3000,
    spent: 2648,
    month: budgetMonth,
    year: budgetYear,
  },
];

export const mockSavingsGoals = [
  {
    _id: "goal-001",
    title: "Emergency Fund",
    targetAmount: 50000,
    currentAmount: 18000,
    deadline: "2027-03-31",
  },
  {
    _id: "goal-002",
    title: "New Laptop",
    targetAmount: 70000,
    currentAmount: 24500,
    deadline: "2027-06-30",
  },
];

export function getMockSummary(
  transactions = mockTransactions
) {
  const safeTransactions = Array.isArray(transactions)
    ? transactions
    : [];

  const getValidAmount = (amount) => {
    const value = Number(amount);

    return Number.isFinite(value) && value > 0
      ? value
      : 0;
  };

  const income = safeTransactions
    .filter((item) => item?.type === "income")
    .reduce(
      (sum, item) => sum + getValidAmount(item?.amount),
      0
    );

  const expenses = safeTransactions
    .filter((item) => item?.type === "expense")
    .reduce(
      (sum, item) => sum + getValidAmount(item?.amount),
      0
    );

  const balance = income - expenses;

  return {
    income,
    expenses,
    balance,
    transactionCount: safeTransactions.length,
    savingsRate:
      income > 0
        ? Math.round((balance / income) * 100)
        : 0,
  };
}
