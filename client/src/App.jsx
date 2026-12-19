import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import { useAuth } from "./context/Authcontext";
import AppLayout from "./components/layout/AppLayout";
import Loader from "./components/common/Loader";

// Authentication
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

// Main pages
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Budgets = lazy(() => import("./pages/Budgets"));
const Reports = lazy(() => import("./pages/Reports"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const SavingGoals = lazy(() => import("./pages/SavingGoals"));
const RecurringExpenses = lazy(() => import("./pages/RecurringExpenses"));
const SharedExpenses = lazy(() => import("./pages/SharedExpenses"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Categories = lazy(() => import("./pages/Categories"));

// Banking
const BankAccounts = lazy(() => import("./pages/BankAccounts"));
const BankingDashboard = lazy(() => import("./pages/banking/BankingDashboard"));
const AddBankAccount = lazy(() => import("./pages/banking/AddBankAccount"));
const EditBankAccount = lazy(() => import("./pages/banking/EditBankAccount"));
const BankAccountDetails = lazy(() => import("./pages/banking/BankAccountDetails"));
const BankTransactions = lazy(() => import("./pages/banking/BankTransactions"));
const CreditCards = lazy(() => import("./pages/banking/CreditCards"));
const AddCreditCard = lazy(() => import("./pages/banking/AddCreditCard"));
const EditCreditCard = lazy(() => import("./pages/banking/EditCreditCard"));
const CreditCardDetails = lazy(() => import("./pages/banking/CreditCardDetails"));
const BankStatements = lazy(() => import("./pages/banking/BankStatements"));
const ImportStatement = lazy(() => import("./pages/banking/ImportStatement"));
const MoneyTransfers = lazy(() => import("./pages/banking/MoneyTransfers"));
const TransferDetails = lazy(() => import("./pages/banking/TransferDetails"));
const Reconciliation = lazy(() => import("./pages/banking/Reconciliation"));
const ReconciliationDetails = lazy(() => import("./pages/banking/ReconciliationDetails"));
const CreditCardPayment = lazy(() => import("./pages/banking/CreditCardPayment"));

// Settings
const ProfileSettings = lazy(() => import("./pages/settings/ProfileSettings"));
const AppearanceSettings = lazy(() => import("./pages/settings/AppearanceSettings"));
const NotificationSettings = lazy(() => import("./pages/settings/NotificationSettings"));
const PreferencesSettings = lazy(() => import("./pages/settings/PreferencesSettings"));
const PrivacySecuritySettings = lazy(() => import("./pages/settings/PrivacySecuritySettings"));
const ContactSupport = lazy(() => import("./pages/settings/ContactSupport"));

// Account management
const AccountManagement = lazy(() => import("./pages/settings/account/AccountManagement"));
const DeactivateAccount = lazy(() => import("./pages/settings/account/DeactivateAccount"));
const DeleteAccount = lazy(() => import("./pages/settings/account/DeleteAccount"));

// 404
const NotFound = lazy(() => import("./pages/NotFound"));

function FullPageLoader({ text }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--finora-canvas)]">
      <Loader text={text} />
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader text="Loading your account..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

function GuestRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <FullPageLoader text="Please wait..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={location.state?.from || "/dashboard"} replace />;
  }

  return children;
}

function ProtectedLayout() {
  return (
    <ProtectedRoute>
      <AppLayout />
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Suspense fallback={<FullPageLoader text="Loading Finora..." />}>
      <Routes>
        {/* Public routes */}
        <Route
          path="/login"
          element={
            <GuestRoute>
              <Login />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <Register />
            </GuestRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Protected routes */}
        <Route element={<ProtectedLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* Main pages */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/saving-goals" element={<SavingGoals />} />
          <Route path="/recurring" element={<RecurringExpenses />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/shared-expenses" element={<SharedExpenses />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/notifications" element={<Notifications />} />

          {/* Banking */}
          <Route path="/banking" element={<BankingDashboard />} />

          {/* Bank accounts */}
          <Route path="/bank-accounts" element={<BankAccounts />} />
          <Route path="/banking/accounts/add" element={<AddBankAccount />} />
          <Route path="/banking/accounts/:accountId" element={<BankAccountDetails />} />
          <Route path="/banking/accounts/:accountId/edit" element={<EditBankAccount />} />
          <Route path="/bank-accounts/add" element={<Navigate to="/banking/accounts/add" replace />} />
          <Route path="/bank-accounts/:accountId" element={<BankAccountDetails />} />
          <Route path="/bank-accounts/:accountId/edit" element={<EditBankAccount />} />

          {/* Bank transactions */}
          <Route path="/bank-transactions" element={<BankTransactions />} />

          {/* Credit cards */}
          <Route path="/credit-cards" element={<CreditCards />} />
          <Route path="/banking/credit-cards/add" element={<AddCreditCard />} />
          <Route path="/banking/credit-cards/:cardId" element={<CreditCardDetails />} />
          <Route path="/banking/credit-cards/:cardId/edit" element={<EditCreditCard />} />
          <Route path="/credit-cards/add" element={<Navigate to="/banking/credit-cards/add" replace />} />
          <Route path="/credit-cards/:cardId/payment" element={<CreditCardPayment />} />
          <Route path="/credit-cards/:cardId" element={<CreditCardDetails />} />
          <Route path="/credit-cards/:cardId/edit" element={<EditCreditCard />} />

          {/* Bank statements */}
          <Route path="/bank-statements" element={<BankStatements />} />
          <Route path="/banking/statements/import" element={<ImportStatement />} />
          <Route path="/bank-statements/import" element={<Navigate to="/banking/statements/import" replace />} />

          {/* Transfers */}
          <Route path="/transfers" element={<MoneyTransfers />} />
          <Route path="/banking/transfers/:transferId" element={<TransferDetails />} />
          <Route path="/money-transfers" element={<Navigate to="/transfers" replace />} />

          {/* Reconciliation */}
          <Route path="/reconciliation" element={<Reconciliation />} />
          <Route path="/banking/reconciliation/:reconciliationId" element={<ReconciliationDetails />} />
          <Route path="/reconciliation/:reconciliationId" element={<ReconciliationDetails />} />

          {/* Settings */}
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/profile" element={<ProfileSettings />} />
          <Route path="/settings/appearance" element={<AppearanceSettings />} />
          <Route path="/settings/preferences" element={<PreferencesSettings />} />
          <Route path="/settings/notifications" element={<NotificationSettings />} />
          <Route path="/settings/privacy" element={<PrivacySecuritySettings />} />
          <Route path="/settings/contact" element={<ContactSupport />} />
          <Route path="/settings/help" element={<Navigate to="/settings/contact" replace />} />
          <Route path="/help" element={<Navigate to="/settings/contact" replace />} />

          {/* Account management */}
          <Route path="/settings/account" element={<AccountManagement />} />
          <Route path="/settings/account/deactivate" element={<DeactivateAccount />} />
          <Route path="/settings/account/delete" element={<DeleteAccount />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
