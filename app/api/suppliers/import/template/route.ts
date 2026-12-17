import { generateSupplierTemplate } from "@/features/suppliers/service/bulk-upload/generate-supplier-template.service";

export async function GET() {
  const buffer = await generateSupplierTemplate();

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="supplier-import-template.xlsx"',
    },
  });
}
