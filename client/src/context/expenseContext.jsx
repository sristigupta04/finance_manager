
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";

import {
  getTransactions,
  addTransaction,
  deleteTransaction,
  updateTransaction,
} from "../services/transactionApi";

const ExpenseContext = createContext(null);

const normalizeTransactions = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.transactions)) return data.transactions;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.transactions)) {
    return data.data.transactions;
  }

  return [];
};

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getTransactionId = (transaction) =>
  transaction?._id ?? transaction?.id ?? null;

const getResponseTransaction = (data) =>
  data?.transaction ??
  data?.data?.transaction ??
  data?.data ??
  data;

const upsertTransaction = (previous, transaction) => {
  const id = getTransactionId(transaction);

  if (id == null) {
    return previous;
  }

  const exists = previous.some(
    (item) =>
      String(getTransactionId(item)) === String(id)
  );

  if (!exists) {
    return [transaction, ...previous];
  }

  return previous.map((item) =>
    String(getTransactionId(item)) === String(id)
      ? transaction
      : item
  );
};

export function ExpenseProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const requestIdRef = useRef(0);

  // Fetch transactions.
  const fetchTransactions = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (mountedRef.current) {
      setLoading(true);
      setError("");
    }

    try {
      const data = await getTransactions();
      const normalizedData = normalizeTransactions(data);

      // Ignore older responses if a newer request has started.
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setTransactions(normalizedData);
        setError("");
      }

      return normalizedData;
    } catch (err) {
      const message = getErrorMessage(
        err,
        "Unable to load transactions."
      );

      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        console.error("Fetch transactions failed:", err);
        setError(message);
      }

      throw new Error(message);
    } finally {
      if (
        mountedRef.current &&
        requestId === requestIdRef.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  // Track provider lifecycle.
  useEffect(() => {
    mountedRef.current = true;

    fetchTransactions().catch(() => {
      // Error is already stored in context.
    });

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, [fetchTransactions]);

  // Add transaction.
  const addExpense = useCallback(async (transaction) => {
    try {
      const data = await addTransaction(transaction);
      const newTransaction = getResponseTransaction(data);

      if (!getTransactionId(newTransaction)) {
        throw new Error(
          "Transaction was saved, but the server did not return its ID."
        );
      }

      if (mountedRef.current) {
        setTransactions((previous) =>
          upsertTransaction(previous, newTransaction)
        );
        setError("");
      }

      return newTransaction;
    } catch (err) {
      const message = getErrorMessage(
        err,
        "Unable to add transaction."
      );

      if (mountedRef.current) {
        setError(message);
      }

      throw new Error(message);
    }
  }, []);

  // Edit transaction.
  const editExpense = useCallback(
    async (id, updatedTransaction) => {
      if (id == null || id === "") {
        throw new Error("Transaction ID is missing.");
      }

      try {
        const data = await updateTransaction(
          id,
          updatedTransaction
        );

        const updatedItem = getResponseTransaction(data);

        if (!getTransactionId(updatedItem)) {
          throw new Error(
            "Transaction was updated, but the server did not return its ID."
          );
        }

        if (mountedRef.current) {
          setTransactions((previous) =>
            previous.map((item) =>
              String(getTransactionId(item)) === String(id)
                ? updatedItem
                : item
            )
          );

          setError("");
        }

        return updatedItem;
      } catch (err) {
        const message = getErrorMessage(
          err,
          "Unable to update transaction."
        );

        if (mountedRef.current) {
          setError(message);
        }

        throw new Error(message);
      }
    },
    []
  );

  // Delete transaction.
  const removeExpense = useCallback(async (id) => {
    if (id == null || id === "") {
      throw new Error("Transaction ID is missing.");
    }

    try {
      await deleteTransaction(id);

      if (mountedRef.current) {
        setTransactions((previous) =>
          previous.filter(
            (item) =>
              String(getTransactionId(item)) !== String(id)
          )
        );

        setError("");
      }
    } catch (err) {
      const message = getErrorMessage(
        err,
        "Unable to delete transaction."
      );

      if (mountedRef.current) {
        setError(message);
      }

      throw new Error(message);
    }
  }, []);

  // Clear context error.
  const clearError = useCallback(() => {
    setError("");
  }, []);

  const value = useMemo(
    () => ({
      transactions,
      loading,
      error,
      fetchTransactions,
      addExpense,
      editExpense,
      removeExpense,
      clearError,
    }),
    [
      transactions,
      loading,
      error,
      fetchTransactions,
      addExpense,
      editExpense,
      removeExpense,
      clearError,
    ]
  );

  return (
    <ExpenseContext.Provider value={value}>
      {children}
    </ExpenseContext.Provider>
  );
}

export function useExpense() {
  const context = useContext(ExpenseContext);

  if (context === null) {
    throw new Error(
      "useExpense must be used inside an ExpenseProvider."
    );
  }

  return context;
}

export default ExpenseContext;
