
import { useCallback, useEffect, useRef, useState } from "react";
import bankAccountService from "../services/bankAccountService";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getAccountId = (account) =>
  account?._id ?? account?.id ?? null;

const getResponseAccount = (result) =>
  result?.account ??
  result?.data?.account ??
  result?.data ??
  result;

const normalizeAccounts = (result) => {
  const list =
    result?.accounts ??
    result?.data?.accounts ??
    result?.data ??
    result;

  if (!Array.isArray(list)) {
    throw new Error("Invalid bank accounts response.");
  }

  return list;
};

export default function useBankAccount({ autoFetch = true } = {}) {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const loadingCountRef = useRef(0);
  const fetchRequestRef = useRef(0);

  // Safely manage loading across overlapping operations.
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
    const message = getErrorMessage(err, fallback);

    if (mountedRef.current) {
      setError(message);
    }

    return message;
  }, []);

  // Track hook lifecycle.
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      fetchRequestRef.current += 1;
    };
  }, []);

  // Fetch all bank accounts.
  const fetchAccounts = useCallback(
    async (params = {}) => {
      const requestId = ++fetchRequestRef.current;

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankAccountService.getAll(params);
        const accountList = normalizeAccounts(result);

        // Prevent older requests from overwriting newer data.
        if (
          mountedRef.current &&
          requestId === fetchRequestRef.current
        ) {
          setAccounts(accountList);
        }

        return accountList;
      } catch (err) {
        const message = setOperationError(
          err,
          "Failed to load bank accounts."
        );

        throw new Error(message);
      } finally {
        stopLoading();
      }
    },
    [startLoading, stopLoading, setOperationError]
  );

  // Create a bank account.
  const createAccount = useCallback(
    async (accountData) => {
      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankAccountService.create(accountData);
        const newAccount = getResponseAccount(result);

        if (
          newAccount &&
          typeof newAccount === "object" &&
          !Array.isArray(newAccount)
        ) {
          const newId = getAccountId(newAccount);

          if (mountedRef.current) {
            setAccounts((previous) => {
              const exists =
                newId != null &&
                previous.some(
                  (account) =>
                    String(getAccountId(account)) === String(newId)
                );

              return exists
                ? previous.map((account) =>
                    String(getAccountId(account)) === String(newId)
                      ? { ...account, ...newAccount }
                      : account
                  )
                : [newAccount, ...previous];
            });
          }
        }

        return result;
      } catch (err) {
        const message = setOperationError(
          err,
          "Failed to create bank account."
        );

        throw new Error(message);
      } finally {
        stopLoading();
      }
    },
    [startLoading, stopLoading, setOperationError]
  );

  // Update a bank account.
  const updateAccount = useCallback(
    async (id, accountData) => {
      if (id == null || id === "") {
        throw new Error("Bank account ID is missing.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankAccountService.update(
          id,
          accountData
        );

        const updatedAccount = getResponseAccount(result);

        if (
          updatedAccount &&
          typeof updatedAccount === "object" &&
          !Array.isArray(updatedAccount)
        ) {
          if (mountedRef.current) {
            setAccounts((previous) =>
              previous.map((account) =>
                String(getAccountId(account)) === String(id)
                  ? { ...account, ...updatedAccount }
                  : account
              )
            );
          }
        }

        return result;
      } catch (err) {
        const message = setOperationError(
          err,
          "Failed to update bank account."
        );

        throw new Error(message);
      } finally {
        stopLoading();
      }
    },
    [startLoading, stopLoading, setOperationError]
  );

  // Delete a bank account.
  const deleteAccount = useCallback(
    async (id) => {
      if (id == null || id === "") {
        throw new Error("Bank account ID is missing.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankAccountService.remove(id);

        if (mountedRef.current) {
          setAccounts((previous) =>
            previous.filter(
              (account) =>
                String(getAccountId(account)) !== String(id)
            )
          );
        }

        return result;
      } catch (err) {
        const message = setOperationError(
          err,
          "Failed to delete bank account."
        );

        throw new Error(message);
      } finally {
        stopLoading();
      }
    },
    [startLoading, stopLoading, setOperationError]
  );

  // Refresh one account's balance.
  const refreshBalance = useCallback(
    async (id) => {
      if (id == null || id === "") {
        throw new Error("Bank account ID is missing.");
      }

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await bankAccountService.getBalance(id);

        const balanceData =
          result?.account ??
          result?.data?.account ??
          result?.data ??
          result;

        const balance =
          balanceData?.currentBalance ??
          balanceData?.balance ??
          balanceData?.current_balance;

        if (
          balance !== undefined &&
          balance !== null &&
          Number.isFinite(Number(balance)) &&
          mountedRef.current
        ) {
          setAccounts((previous) =>
            previous.map((account) =>
              String(getAccountId(account)) === String(id)
                ? { ...account, currentBalance: Number(balance) }
                : account
            )
          );
        }

        return result;
      } catch (err) {
        const message = setOperationError(
          err,
          "Failed to refresh account balance."
        );

        throw new Error(message);
      }
    },
    [setOperationError]
  );

  // Automatically load accounts when enabled.
  useEffect(() => {
    if (!autoFetch) return;

    fetchAccounts().catch(() => {
      // Error is already stored in hook state.
    });
  }, [autoFetch, fetchAccounts]);

  // Clear displayed error.
  const clearError = useCallback(() => {
    if (mountedRef.current) {
      setError("");
    }
  }, []);

  return {
    accounts,
    loading,
    error,
    setAccounts,
    fetchAccounts,
    createAccount,
    updateAccount,
    deleteAccount,
    refreshBalance,
    clearError,
  };
}
