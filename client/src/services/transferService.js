import api from "./api";

const BASE_URL = "/transfers";

const validateId = (id) => {
  if (!id || !/^[a-f\d]{24}$/i.test(String(id))) {
    throw new Error("A valid transfer ID is required.");
  }
};

const validateTransfer = (transfer) => {
  if (
    !transfer ||
    typeof transfer !== "object" ||
    Array.isArray(transfer)
  ) {
    throw new Error("Valid transfer details are required.");
  }
};

const makeIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

const getTransfers = async (params = {}) => {
  const { data } = await api.get(BASE_URL, { params });
  return data;
};

const addTransfer = async (transfer) => {
  validateTransfer(transfer);

  const { data } = await api.post(BASE_URL, transfer, {
    headers: { "Idempotency-Key": makeIdempotencyKey() },
  });

  return data;
};

const getTransferById = async (id) => {
  validateId(id);

  const { data } = await api.get(`${BASE_URL}/${encodeURIComponent(id)}`);
  return data;
};

const getTransfersByAccount = async (accountId, params = {}) => {
  validateId(accountId);

  const { data } = await api.get(BASE_URL, {
    params: { ...params, accountId },
  });

  return data;
};

const cancelTransfer = async (id) => {
  validateId(id);

  const { data } = await api.post(`${BASE_URL}/${encodeURIComponent(id)}/cancel`);
  return data;
};

const transferService = {
  getAll: getTransfers,
  create: addTransfer,
  getById: getTransferById,
  getByAccount: getTransfersByAccount,
  cancel: cancelTransfer,
};

export default transferService;
