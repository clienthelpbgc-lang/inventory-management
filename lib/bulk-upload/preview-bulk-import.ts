import axios from "axios";

import type { BulkUploadPreview } from "@/components/bulk-upload/bulk-upload-dialog";

// Sends the file to an import route in preview mode: the server checks it
// and returns its rows and errors without saving anything.
export async function previewBulkImport(
  url: string,
  file: File,
): Promise<BulkUploadPreview> {
  const formData = new FormData();

  formData.append("file", file);

  const { data } = await axios.post(url, formData, {
    params: { mode: "preview" },
  });

  return data.data;
}
