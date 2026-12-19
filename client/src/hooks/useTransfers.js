
import { useCallback, useEffect, useRef, useState } from "react";
import transferService from "../services/transferService";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getTransferId = (transfer) =>
  transfer?._id ?? transfer?.id ?? null;

const normalizeTransfers = (result) => {
  const list =
    result?.transfers ??
    result?.data?.transfers ??
    result?.data?.data?.transfers ??
    result?.data ??
    result;

  if (!Array.isArray(list)) {
    throw new Error("Invalid transfers response.");
  }

  return list;
};

const getResponseTransfer = (result) =>
  result?.transfer ??
  result?.data?.transfer ??
  result?.data?.data?.transfer ??
  result?.data ??
  result;

export default function useTransfer({ autoFetch = true } = {}) {
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const loadingCountRef = useRef(0);
  const requestIdRef = useRef(0);

  // Manage loading across overlapping requests.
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

  // Fetch all transfers.
  const fetchTransfers = useCallback(
    async (params = {}) => {
      const requestId = ++requestIdRef.current;

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transferService.getAll(params);
        const list = normalizeTransfers(result);

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setTransfers(list);
        }

        return list;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setError(
            getErrorMessage(err, "Failed to load transfers.")
          );
        }

        throw err;
      } finally {
        stopLoading();
      }
    },
    [startLoading, stopLoading]
  );

  // Create a transfer.
  const createTransfer = useCallback(
    async (transferData) => {
      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transferService.create(transferData);
        const newTransfer = getResponseTransfer(result);
        const newId = getTransferId(newTransfer);

        if (
          newTransfer &&
          typeof newTransfer === "object" &&
          newId != null &&
          mountedRef.current
        ) {
          setTransfers((previous) => [
            newTransfer,
            ...previous.filter(
              (item) =>
                String(getTransferId(item)) !== String(newId)
            ),
          ]);
        }

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to create transfer."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Fetch transfers for one account.
  const fetchTransfersByAccount = useCallback(
    async (accountId, params = {}) => {
      if (accountId == null || accountId === "") {
        throw new Error("A valid account ID is required.");
      }

      const requestId = ++requestIdRef.current;

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transferService.getByAccount(
          accountId,
          params
        );

        const list = normalizeTransfers(result);

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setTransfers(list);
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
              "Failed to load account transfers."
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

  // Cancel a pending transfer.
  const cancelTransfer = useCallback(
    async (transferId) => {
      if (transferId == null || transferId === "") {
        throw new Error("A valid transfer ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await transferService.cancel(transferId);

        // Fetch authoritative transfer status after cancellation.
        const refreshed = await transferService.getAll();
        const list = normalizeTransfers(refreshed);

        if (mountedRef.current) {
          setTransfers(list);
        }

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to cancel transfer."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Fetch one transfer's details.
  const fetchTransferById = useCallback(
    async (transferId) => {
      if (transferId == null || transferId === "") {
        throw new Error("A valid transfer ID is required.");
      }

      if (mountedRef.current) {
        setError("");
      }

      try {
        return await transferService.getById(transferId);
      } catch (err) {
        setOperationError(
          err,
          "Failed to load transfer details."
        );
        throw err;
      }
    },
    [setOperationError]
  );

  // Refresh transfers.
  const refreshTransfers = useCallback(
    (params = {}) => fetchTransfers(params),
    [fetchTransfers]
  );

  // Clear error.
  const clearError = useCallback(() => {
    setError("");
  }, []);

  // Mount/unmount handling.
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

    fetchTransfers().catch(() => {
      // Error is already stored in state.
    });
  }, [autoFetch, fetchTransfers]);

  return {
    transfers,
    setTransfers,
    loading,
    error,
    clearError,
    fetchTransfers,
    fetchTransfersByAccount,
    createTransfer,
    cancelTransfer,
    fetchTransferById,
    refreshTransfers,
  };
}
