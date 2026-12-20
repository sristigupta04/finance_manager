
import { useCallback, useEffect, useRef, useState } from "react";
import transactionApi from "../services/transactionApi";

function normalizeTransactions(result) {
  const list =
    result?.transactions ??
    result?.data?.transactions ??
    result?.data?.data?.transactions ??
    result?.data ??
    result;

  if (!Array.isArray(list)) {
    throw new Error("Invalid transactions response.");
  }

  return list;
}

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

function getTransactionId(transaction) {
  return transaction?._id ?? transaction?.id ?? null;
}

function getResponseTransaction(result) {
  return (
    result?.transaction ??
    result?.data?.transaction ??
    result?.data?.data?.transaction ??
    result?.data ??
    result
  );
}

export default function useExpense({ autoFetch = true } = {}) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const loadingCountRef = useRef(0);
  const requestIdRef = useRef(0);

  // Handle overlapping API requests.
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

  // Fetch transactions.
  const fetchTransactions = useCallback(
    async (params = {}) => {
      const requestId = ++requestIdRef.current;

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transactionApi.getAll(params);
        const list = normalizeTransactions(result);

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setTransactions(list);
        }

        return list;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setError(
            getErrorMessage(
              err,
              "Failed to load transactions."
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

  // Create transaction.
  const createTransaction = useCallback(
    async (transactionData) => {
      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transactionApi.create(transactionData);
        const created = getResponseTransaction(result);
        const createdId = getTransactionId(created);

        if (
          created &&
          typeof created === "object" &&
          createdId != null
        ) {
          if (mountedRef.current) {
            setTransactions((previous) => [
              created,
              ...previous.filter(
                (item) =>
                  String(getTransactionId(item)) !==
                  String(createdId)
              ),
            ]);
          }
        } else {
          // If API does not return the created record, refresh.
          await fetchTransactions();
        }

        return created;
      } catch (err) {
        setOperationError(
          err,
          "Failed to create transaction."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [fetchTransactions, setOperationError, startLoading, stopLoading]
  );

  // Update transaction.
  const updateTransaction = useCallback(
    async (id, transactionData) => {
      if (id == null || id === "") {
        throw new Error("Transaction ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transactionApi.update(
          id,
          transactionData
        );

        const updated = getResponseTransaction(result);
        const updatedId = getTransactionId(updated);

        if (
          updated &&
          typeof updated === "object" &&
          updatedId != null
        ) {
          if (mountedRef.current) {
            setTransactions((previous) =>
              previous.map((item) =>
                String(getTransactionId(item)) === String(id)
                  ? { ...item, ...updated }
                  : item
              )
            );
          }
        } else {
          await fetchTransactions();
        }

        return updated;
      } catch (err) {
        setOperationError(
          err,
          "Failed to update transaction."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [fetchTransactions, setOperationError, startLoading, stopLoading]
  );

  // Delete transaction.
  const deleteTransaction = useCallback(
    async (id) => {
      if (id == null || id === "") {
        throw new Error("Transaction ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transactionApi.remove(id);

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
          "Failed to delete transaction."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Clear error manually.
  const clearError = useCallback(() => {
    setError("");
  }, []);

  // Mount/unmount lifecycle.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  // Initial fetch.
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
    clearError,
    fetchTransactions,

    // Original names.
    createTransaction,
    updateTransaction,
    deleteTransaction,

    // Dashboard compatibility aliases.
    addExpense: createTransaction,
    editExpense: updateTransaction,
    removeExpense: deleteTransaction,
  };
}
