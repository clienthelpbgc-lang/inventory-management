export const formatDate = (
  value?: string | Date | null,
) => {
  if (!value) return "N/A";

  const date = value instanceof Date ? value : new Date(value);

  if (isNaN(date.getTime())) {
    return "N/A";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};
// Today's date as YYYY-MM-DD in the browser's local timezone, for date inputs.
// toISOString() gives the UTC date, which is the previous day in IST between
// midnight and 05:30.
export const todayLocalDate = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
};
