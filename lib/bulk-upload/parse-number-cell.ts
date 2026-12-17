// Plain decimal numbers only: "12", "-3", "4.5", ".5", "1e3". Number() alone
// would also accept "0x10" (16), "0b11" (3) and "0o7" (7), which are almost
// certainly typos in a spreadsheet. Anything else becomes NaN, which row
// validation reports as an invalid number.
const DECIMAL = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

export function parseNumberCell(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;

  return DECIMAL.test(raw) ? Number(raw) : Number.NaN;
}
