
import { useCallback, useEffect, useRef, useState } from "react";
import creditCardService from "../services/creditCardService";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getCardId = (card) =>
  card?._id ?? card?.id ?? null;

const normalizeCards = (result) => {
  const cards =
    result?.cards ??
    result?.creditCards ??
    result?.data?.cards ??
    result?.data?.creditCards ??
    result?.data?.data?.cards ??
    result?.data ??
    result;

  if (!Array.isArray(cards)) {
    throw new Error("Invalid credit cards response.");
  }

  return cards;
};

const getResponseCard = (result) =>
  result?.card ??
  result?.data?.card ??
  result?.data?.data?.card ??
  result?.data ??
  result;

export default function useCreditCard({ autoFetch = true } = {}) {
  const [creditCards, setCreditCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mountedRef = useRef(false);
  const loadingCountRef = useRef(0);
  const requestIdRef = useRef(0);

  // Keep loading correct during overlapping operations.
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

  // Fetch all credit cards.
  const fetchCreditCards = useCallback(
    async (params = {}) => {
      const requestId = ++requestIdRef.current;

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await creditCardService.getAll(params);
        const cards = normalizeCards(result);

        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setCreditCards(cards);
        }

        return cards;
      } catch (err) {
        if (
          mountedRef.current &&
          requestId === requestIdRef.current
        ) {
          setError(
            getErrorMessage(
              err,
              "Failed to load credit cards."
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

  // Create a credit card.
  const createCreditCard = useCallback(
    async (cardData) => {
      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await creditCardService.create(cardData);
        const newCard = getResponseCard(result);
        const newCardId = getCardId(newCard);

        if (
          newCard &&
          typeof newCard === "object" &&
          newCardId != null &&
          mountedRef.current
        ) {
          setCreditCards((previous) => [
            newCard,
            ...previous.filter(
              (card) =>
                String(getCardId(card)) !== String(newCardId)
            ),
          ]);
        }

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to add credit card."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Update a credit card.
  const updateCreditCard = useCallback(
    async (cardId, cardData) => {
      if (cardId == null || cardId === "") {
        throw new Error("A valid credit card ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await creditCardService.update(
          cardId,
          cardData
        );

        const updatedCard = getResponseCard(result);

        if (
          updatedCard &&
          typeof updatedCard === "object" &&
          mountedRef.current
        ) {
          setCreditCards((previous) =>
            previous.map((card) =>
              String(getCardId(card)) === String(cardId)
                ? { ...card, ...updatedCard }
                : card
            )
          );
        }

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to update credit card."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Delete a credit card.
  const deleteCreditCard = useCallback(
    async (cardId) => {
      if (cardId == null || cardId === "") {
        throw new Error("A valid credit card ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await creditCardService.remove(cardId);

        if (mountedRef.current) {
          setCreditCards((previous) =>
            previous.filter(
              (card) =>
                String(getCardId(card)) !== String(cardId)
            )
          );
        }

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to delete credit card."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Record a credit card payment.
  const makePayment = useCallback(
    async (cardId, paymentData) => {
      if (cardId == null || cardId === "") {
        throw new Error("A valid credit card ID is required.");
      }

      startLoading();

      if (mountedRef.current) {
        setError("");
      }

      try {
        const result = await creditCardService.makePayment(
          cardId,
          paymentData
        );

        // Refresh card balances after successful payment.
        const updatedCards = await creditCardService.getAll();
        const cards = normalizeCards(updatedCards);

        if (mountedRef.current) {
          setCreditCards(cards);
        }

        return result;
      } catch (err) {
        setOperationError(
          err,
          "Failed to process credit card payment."
        );
        throw err;
      } finally {
        stopLoading();
      }
    },
    [setOperationError, startLoading, stopLoading]
  );

  // Fetch payment history for a specific card.
  const fetchPayments = useCallback(
    async (cardId, params = {}) => {
      if (cardId == null || cardId === "") {
        throw new Error("A valid credit card ID is required.");
      }

      if (mountedRef.current) {
        setError("");
      }

      try {
        return await creditCardService.getPayments(
          cardId,
          params
        );
      } catch (err) {
        setOperationError(
          err,
          "Failed to load payment history."
        );
        throw err;
      }
    },
    [setOperationError]
  );

  // Clear error manually.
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

  // Automatically load credit cards.
  useEffect(() => {
    if (!autoFetch) return;

    fetchCreditCards().catch(() => {
      // Error is already stored in state.
    });
  }, [autoFetch, fetchCreditCards]);

  return {
    creditCards,
    setCreditCards,
    loading,
    error,
    clearError,
    fetchCreditCards,
    createCreditCard,
    updateCreditCard,
    deleteCreditCard,
    makePayment,
    fetchPayments,
  };
}
