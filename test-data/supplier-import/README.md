# Supplier import edge-case files

Upload each file on the Suppliers page → Bulk Upload and compare the preview
with the expected result below. Names start with "Edge Test" so the test
suppliers are easy to find and delete afterwards.

| File | Expected |
| --- | --- |
| `01-row-edge-cases.xlsx` | Preview lists 45 rows: 20 ready (19 if "SHREE JEES HARDWARE" already exists), 25 with errors. The last column, "Expected result", says what each row should show; the importer ignores it. Rows 21–23 (empty, spaces only, blank formula) must not appear. Import stays disabled while any row has an error. |
| `02-header-variants-ok.xlsx` | 2 rows ready. Headers use odd capitals and spaces, columns are reordered, an unknown "Notes" column is ignored, and optional columns are missing. |
| `03-wrong-sheet-name.xlsx` | Rejected: worksheet "Supplier Import" not found. |
| `04-missing-company-name-column.xlsx` | Rejected: missing required column "Company Name". |
| `05-duplicate-header.xlsx` | Rejected: duplicate header "EMAIL" ("Email" is already there). |
| `06-no-data-rows.xlsx` | Rejected: the file has no supplier rows. |
| `07-exactly-1000-rows-ok.xlsx` | 1,000 rows ready (the maximum). |
| `08-1001-rows-too-many.xlsx` | Rejected: more than 1,000 rows. |
| `09-not-an-excel-file.xlsx` | Rejected: could not read the file. |
| `10-title-row-above-headers.xlsx` | Rejected: missing required column (headers must be in row 1). |

Row 28 in file 01 ("SHREE JEES HARDWARE") is an error only if that supplier
already exists in your list; it is in `suppliers-import.csv`.

To check the "already exists" error after a successful import, upload the
same file again: every row should then say the supplier already exists.
