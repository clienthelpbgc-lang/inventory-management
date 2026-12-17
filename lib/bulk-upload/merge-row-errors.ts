import { RowValidationResult } from "./row-validation-error";

// Keeps the first error reported for each row, ordered by row number, so a
// row that fails field validation isn't also reported as a duplicate.
export function mergeRowErrors<T extends Pick<RowValidationResult<unknown>, "rowNumber">>(
  ...lists: T[][]
): T[] {
  const byRow = new Map<number, T>();

  for (const list of lists) {
    for (const error of list) {
      if (!byRow.has(error.rowNumber)) {
        byRow.set(error.rowNumber, error);
      }
    }
  }

  return [...byRow.values()].sort((a, b) => a.rowNumber - b.rowNumber);
}
