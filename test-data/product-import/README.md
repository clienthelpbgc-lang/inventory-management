# Product import edge-case files

Upload each file on the Inventory page → Bulk Upload and compare the preview
with the expected result below. Product names start with "Edge" so test
products are easy to find and delete afterwards.

## Before you test supplier matching and "already exists"

`01-row-edge-cases.xlsx` expects your account to already have:

- **Products:** "Steel Hinge 4in" in category "Hardware", and "Plywood 18mm"
  in category "Ply".
- **Suppliers:** "Shree Jees Hardware" (active), "Baba Laminates" (active),
  "Old Timber Co" (inactive), "Acme" and "ACME" (both active), "Ravi Traders"
  (inactive) and "RAVI TRADERS" (active).

Without them, the supplier rows show "not found" and the two "already
exists" rows (61 and 62) are ready instead of errors. Everything else does
not depend on your data.

## Expected results

| File | Expected |
| --- | --- |
| `01-row-edge-cases.xlsx` | Preview lists 59 rows: 28 ready, 31 with errors. The last column, "Expected result", says what each row should show; the importer ignores it. Rows 30–32 (empty, spaces only, blank formula) must not appear. Import stays disabled while any row has an error. The Supplier column in the preview shows the matched supplier, or why none will be linked. |
| `02-header-variants-ok.xlsx` | 2 rows ready. Headers use odd capitals and spaces, columns are reordered, an unknown column is ignored and optional columns are missing. Row 2 links to Baba Laminates. |
| `03-old-template-no-supplier-column-ok.xlsx` | 1 row ready: files from the template before the Supplier column still import. |
| `04-wrong-sheet-name.xlsx` | Rejected: worksheet "Product Import" not found. |
| `05-missing-required-column.xlsx` | Rejected: missing required column "Opening Stock". |
| `06-duplicate-header.xlsx` | Rejected: duplicate header "product name". |
| `07-no-data-rows.xlsx` | Rejected: the file has no product rows. |
| `08-exactly-1000-rows-ok.xlsx` | 1,000 rows ready (the maximum). |
| `09-1001-rows-too-many.xlsx` | Rejected: more than 1,000 rows. |
| `10-not-an-excel-file.xlsx` | Rejected: could not read the file. |
| `11-title-row-above-headers.xlsx` | Rejected: missing required column (headers must be in row 1). |
| `12-duplicate-blocks-import.xlsx` | Row 4 is a duplicate of row 2 (different capitals), so Import stays disabled even though rows 2–3 are fine. |
| `13-valid-import-end-to-end.xlsx` | All 3 rows ready; the file to actually import. Before uploading, replace "PUT AN ACTIVE SUPPLIER NAME HERE" with one of your active suppliers: row 2 should then be linked to it. Row 4's supplier is not found, so it is imported without one. Upload it a second time afterwards: every row should then say the product already exists. |
