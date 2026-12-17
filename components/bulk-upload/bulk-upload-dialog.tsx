"use client";

import { useCallback, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import { AxiosError } from "axios";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api-error";
import { RowValidationResult } from "@/lib/bulk-upload/row-validation-error";

type RowError = RowValidationResult<Record<string, unknown>>;

type PreviewRow = { rowNumber: number } & Record<string, unknown>;

export type BulkUploadPreview = {
  rows: PreviewRow[];
  errors: RowError[];
};

export type BulkUploadColumn = {
  key: string;
  header: string;
};

type BulkUploadDialogProps = {
  title: string;
  description: string;
  successMessage: string;
  triggerLabel?: string;
  columns: BulkUploadColumn[];
  isUploading: boolean;
  preview: (file: File) => Promise<BulkUploadPreview>;
  upload: (file: File) => Promise<{ message?: string }>;
};

const formatCell = (value: unknown) =>
  value === undefined || value === null || value === "" ? "—" : String(value);

export function BulkUploadDialog({
  title,
  description,
  successMessage,
  triggerLabel = "Bulk Upload",
  columns,
  isUploading,
  preview,
  upload,
}: BulkUploadDialogProps) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<BulkUploadPreview | null>(
    null,
  );
  const [isPreviewing, setIsPreviewing] = useState(false);
  // The file currently being previewed; a result for any other file is stale.
  const currentFileRef = useRef<File | null>(null);

  const reset = () => {
    currentFileRef.current = null;
    setFile(null);
    setPreviewData(null);
    setIsPreviewing(false);
  };

  const runPreview = useCallback(
    async (selected: File) => {
      currentFileRef.current = selected;
      setIsPreviewing(true);

      try {
        const result = await preview(selected);

        if (currentFileRef.current === selected) setPreviewData(result);
      } catch (error) {
        if (currentFileRef.current !== selected) return;

        toast.error(getApiErrorMessage(error, "Could not read the file."));
        currentFileRef.current = null;
        setFile(null);
      } finally {
        if (currentFileRef.current === selected) setIsPreviewing(false);
      }
    },
    [preview],
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const selected = acceptedFiles[0];

      if (!selected) return;

      setFile(selected);
      setPreviewData(null);
      void runPreview(selected);
    },
    [runPreview],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: false,
    maxFiles: 1,
    accept: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
    },
    onDrop,
  });

  const errorsByRow = new Map(
    (previewData?.errors ?? []).map((error) => [error.rowNumber, error]),
  );
  const rowCount = previewData?.rows.length ?? 0;
  const errorCount = previewData?.errors.length ?? 0;
  const canImport =
    !!file && !!previewData && rowCount > 0 && errorCount === 0;

  const handleImport = async () => {
    if (!file || !canImport) return;

    try {
      const data = await upload(file);

      toast.success(data.message ?? successMessage);

      reset();
      setOpen(false);
    } catch (error) {
      const errors = (error as AxiosError<{ errors?: RowError[] }>).response
        ?.data?.errors;

      // The data may have changed since the preview (e.g. a supplier was
      // added meanwhile): show the new errors in the table.
      if (errors && errors.length > 0 && previewData) {
        setPreviewData({ ...previewData, errors });
      } else {
        toast.error(getApiErrorMessage(error));
      }
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">{triggerLabel}</Button>
      </DialogTrigger>

      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>

          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-4">
          {!file && (
            <div
              {...getRootProps()}
              className={cn(
                "cursor-pointer rounded-xl border-2 border-dashed p-10 transition-colors",
                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/50",
              )}
            >
              <input {...getInputProps()} />

              <div className="flex flex-col items-center gap-4 text-center">
                <div className="rounded-full bg-muted p-4">
                  <Upload className="size-7" />
                </div>

                <div>
                  <p className="font-medium">
                    {isDragActive
                      ? "Drop your Excel file here"
                      : "Drag & drop your Excel file"}
                  </p>

                  <p className="mt-1 text-sm text-muted-foreground">
                    or click to browse
                  </p>
                </div>

                <p className="text-xs text-muted-foreground">
                  Only .xlsx files are supported. You can review the rows
                  before anything is imported.
                </p>
              </div>
            </div>
          )}

          {file && (
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="size-8 text-green-600" />

                <div>
                  <p className="font-medium">{file.name}</p>

                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={reset}
                disabled={isUploading}
                aria-label="Remove file"
              >
                <X className="size-4" />
              </Button>
            </div>
          )}

          {isPreviewing && (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              Checking file…
            </div>
          )}

          {previewData && (
            <>
              <div
                className={cn(
                  "flex items-center gap-2 rounded-lg border p-3 text-sm",
                  errorCount > 0
                    ? "border-destructive/50 bg-destructive/5 text-destructive"
                    : "border-green-600/30 bg-green-600/5 text-green-700",
                )}
              >
                {errorCount > 0 ? (
                  <AlertCircle className="size-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="size-4 shrink-0" />
                )}

                {rowCount === 0
                  ? "The file has no rows to import."
                  : errorCount > 0
                    ? `${errorCount} of ${rowCount} row${rowCount > 1 ? "s have" : " has"} errors. Fix them in the file and upload it again.`
                    : `${rowCount} row${rowCount > 1 ? "s" : ""} ready to import.`}
              </div>

              <Table
                containerClassName="max-h-[50vh] overflow-auto rounded-lg border"
                className="text-xs"
              >
                <TableHeader className="sticky top-0 z-10 bg-muted">
                  <TableRow>
                    <TableHead className="w-14">Row</TableHead>
                    <TableHead>Status</TableHead>
                    {columns.map((column) => (
                      <TableHead key={column.key} className="whitespace-nowrap">
                        {column.header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {previewData.rows.map((row) => {
                    const error = errorsByRow.get(row.rowNumber);

                    return (
                      <TableRow
                        key={row.rowNumber}
                        className={cn(error && "bg-destructive/5")}
                      >
                        <TableCell className="text-muted-foreground">
                          {row.rowNumber}
                        </TableCell>

                        <TableCell className="min-w-48 whitespace-normal">
                          {error ? (
                            <span className="text-destructive">
                              {error.message}
                            </span>
                          ) : (
                            <Badge variant="secondary">Ready</Badge>
                          )}
                        </TableCell>

                        {columns.map((column) => (
                          <TableCell
                            key={column.key}
                            className={cn(
                              "max-w-60 truncate",
                              error?.field === column.key &&
                                "font-medium text-destructive",
                            )}
                            title={formatCell(row[column.key])}
                          >
                            {formatCell(row[column.key])}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </>
          )}

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>

            <Button disabled={!canImport || isUploading} onClick={handleImport}>
              {isUploading
                ? "Importing..."
                : canImport
                  ? `Import ${rowCount} row${rowCount > 1 ? "s" : ""}`
                  : "Import"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
