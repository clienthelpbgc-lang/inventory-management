export function formatCurrency(value: number, fractionDigits = 0): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits === 0 ? 2 : fractionDigits,
  })}`;
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function plural(n: number, word: string): string {
  return `${n.toLocaleString()} ${word}${n !== 1 ? "s" : ""}`;
}
