
import { useCallback, useEffect, useRef, useState } from "react";
import bankTransactionService from "../services/bankTransactionService";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getTransactionId = (transaction) =>
  transaction?._id ?? transaction?.id ?? null;

const normalizeTransactions = (result) => {
  const list =
    result?.transactions ??
    result?.data?.transactions ??
    result?.data?.data?.transactions ??
    result?.data ??
    result;

  if (!Array.isArray(list)) {
    throw new Error("Invalid bank transactions response.");
  }

  return list;
};

export default function useBankTransaction({
  autoFetch = true,
  initialFilters = {},
} = {}) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [filters, setFiltersState] = useState(() => ({
    ...initialFilters,
  }));

  const mountedRef = useRef(false);
  const loadingCountRef = useRef(0);
  const requestIdRef = useRef(0);
  const initialFiltersRef = useRef({ ...initialFilters });

  // Keep loading accurate when multiple requests overlap.
  const startLoading = useCallback(() => {
    loadingCountRef.current += 1;

    if (mountedRef.current) {
      setLoading(true);
    }
  }, []);

  const stopLoading = useCallback(() => {
    loadingCountRef.current = Math.max(
      0,
      loadingCountRef.current - 1
    );

    if (mountedRef.current) {
      setLoading(loadingCountRef.current > 0);
    }
  }, []);

  const setOperationError = useCallback((err, fallback) => {
    if (mountedRef.current) {
      setError(getErrorMessage(err, fallback));
    }
  }, []);

  // Fetch all bank transactions.
  const fetchTransactions = useCallback(
    async (params = {}) => {
      const requestId = ++requestIdRef.current;

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankTransactionService.getAll({
          ...filters,
          ...params,
        });

        const transactionList = normalizeTransactions(result);

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setTransactions(transactionList);
        }

        return transactionList;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setError(
            getErrorMessage(
              err,
              "Failed to load bank transactions."
            )
          );
        }

        throw err;
      } finally {
        stopLoading();
      }
    },
    [filters, startLoading, stopLoading]
  );

  // Create a bank transaction.
  const createTransaction = useCallback(
    async (transactionData) => {
      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result =
          await bankTransactionService.create(transactionData);

        await fetchTransactions();

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to create bank transaction."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [fetchTransactions, setOperationError, startLoading, stopLoading]
  );

  // Update a bank transaction.
  const updateTransaction = useCallback(
    async (id, transactionData) => {
      if (id == null || id === "") {
        throw new Error("A valid transaction ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result =
          await bankTransactionService.update(id, transactionData);

        await fetchTransactions();

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to update bank transaction."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [fetchTransactions, setOperationError, startLoading, stopLoading]
  );

  // Delete a bank transaction.
  const deleteTransaction = useCallback(
    async (id) => {
      if (id == null || id === "") {
        throw new Error("A valid transaction ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankTransactionService.remove(id);

        if (mountedRef.current) {
          setTransactions((previous) =>
            previous.filter(
              (transaction) =>
                String(getTransactionId(transaction)) !== String(id)
            )
          );
        }

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to delete bank transaction."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Fetch transactions for a specific bank account.
  const fetchByAccount = useCallback(
    async (accountId, params = {}) => {
      if (accountId == null || accountId === "") {
        throw new Error("A valid bank account ID is required.");
      }

      const requestId = ++requestIdRef.current;

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankTransactionService.getByAccount(
          accountId,
          {
            ...params,
          }
        );

        const transactionList = normalizeTransactions(result);

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setTransactions(transactionList);
        }

        return transactionList;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setError(
            getErrorMessage(
              err,
              "Failed to load account transactions."
            )
          );
        }

        throw err;
      } finally {
        stopLoading();
      }
    },
    [startLoading, stopLoading]
  );

  // Update filters without replacing existing filters.
  const updateFilters = useCallback((newFilters) => {
    if (
      !newFilters ||
      typeof newFilters !== "object" ||
      Array.isArray(newFilters)
    ) {
      return;
    }

    setFiltersState((previous) => ({
      ...previous,
      ...newFilters,
    }));
  }, []);

  // Reset to the original initial filters.
  const resetFilters = useCallback(() => {
    setFiltersState({
      ...initialFiltersRef.current,
    });
  }, []);

  // Clear the current error.
  const clearError = useCallback(() => {
    setError("");
  }, []);

  // Mount and unmount handling.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  // Automatically fetch when filters change.
  useEffect(() => {
    if (!autoFetch) return;

    fetchTransactions().catch(() => {
      // Error is already stored in state.
    });
  }, [autoFetch, fetchTransactions]);

  return {
    transactions,
    setTransactions,
    loading,
    error,
    filters,
    setFilters: updateFilters,
    resetFilters,
    clearError,
    fetchTransactions,
    fetchByAccount,
    createTransaction,
    updateTransaction,
    deleteTransaction,
  };
}
