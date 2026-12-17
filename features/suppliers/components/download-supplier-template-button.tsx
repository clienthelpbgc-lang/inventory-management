"use client";

import { Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useDownloadSupplierTemplate } from "@/features/suppliers/hooks/use-download-supplier-template";

export function DownloadSupplierTemplateButton() {
  const { mutate, isPending } = useDownloadSupplierTemplate();

  return (
    <Button
      variant="outline"
      onClick={() => mutate()}
      disabled={isPending}
    >
      {isPending ? (
        <>
          <Loader2 className="mr-2 size-4 animate-spin" />
          Downloading...
        </>
      ) : (
        <>
          <Download className="mr-2 size-4" />
          Download Template
        </>
      )}
    </Button>
  );
}
