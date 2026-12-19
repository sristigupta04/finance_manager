// Decimal-safe helpers for monetary values stored as 2-decimal numbers.
// All arithmetic is done in integer minor units (paise/cents) before writing back.

const roundMoney = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return NaN;
  return Math.round((number + Number.EPSILON) * 100) / 100;
};

const toMinor = (value) => Math.round(roundMoney(value) * 100);

const fromMinor = (minor) => minor / 100;

// True when value is a finite number with at most two decimal places.
const isValidMoney = (value) => {
  if (typeof value === "boolean" || value === null || value === "" || value === undefined) {
    return false;
  }
  const number = Number(value);
  if (!Number.isFinite(number)) return false;
  const scaled = number * 100;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
};

const isPositiveMoney = (value) => isValidMoney(value) && Number(value) > 0;

const isValidObjectId = (value) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

const getUserId = (req) => {
  const id = req.user?.id || req.user?._id;
  return isValidObjectId(String(id || "")) ? String(id) : null;
};

module.exports = {
  roundMoney,
  toMinor,
  fromMinor,
  isValidMoney,
  isPositiveMoney,
  isValidObjectId,
  getUserId,
};
