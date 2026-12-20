import { parseCalendarDate } from "./dateOnly";

export default function formatDate(date) {
  if (!date) return "-";

  const formattedDate = parseCalendarDate(date);

  if (!formattedDate) {
    return "-";
  }

  return formattedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
