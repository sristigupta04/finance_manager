// Transaction, budget and goal dates are calendar dates. The API stores them as
// UTC midnight (for example "2026-12-01T00:00:00.000Z"), so converting them with
// `new Date(value)` can move them to the previous day in western time zones.
// Parse calendar dates in local time and leave real timestamps (createdAt) alone.
const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z?)?$/;

export function parseCalendarDate(value) {
  if (value === null || value === undefined || value === "") return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }

  if (typeof value === "string") {
    const match = value.trim().match(CALENDAR_DATE_PATTERN);
    if (match) {
      const [, year, month, day] = match.map(Number);
      const date = new Date(year, month - 1, day);
      return Number.isNaN(date.getTime()) ? null : date;
    }
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toLocalDateString(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toCalendarDateString(value, fallback = "") {
  const date = parseCalendarDate(value);
  return date ? toLocalDateString(date) : fallback;
}
