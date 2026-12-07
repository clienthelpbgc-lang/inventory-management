import { jsPDF } from "jspdf"

import autoTable from "jspdf-autotable"

type CreatePDFParams = {
  title: string

  fileName: string

  headers: string[]

  rows: (string | number)[][]

  orientation?: "portrait" | "landscape"

  /** Optional extra line under the title, e.g. the applied date range. */
  subtitle?: string
}

export function createPDF({
  title,
  fileName,
  headers,
  rows,
  orientation = "landscape",
  subtitle,
}: CreatePDFParams) {
  const doc = new jsPDF({
    orientation,
  })

  doc.setFontSize(20)

  doc.text(title, 14, 20)

  doc.setFontSize(10)

  doc.text(`Generated on ${new Date().toLocaleString()}`, 14, 28)

  if (subtitle) {
    doc.text(subtitle, 14, 34)
  }

  autoTable(doc, {
    head: [headers],

    body: rows,

    startY: subtitle ? 42 : 36,

    theme: "grid",

    styles: {
      fontSize: 9,
      valign: "middle",
    },

    headStyles: {
      fillColor: [24, 24, 27], // black/dark zinc

      textColor: [255, 255, 255], // white

      fontStyle: "bold",
    },

    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },

    tableLineColor: [229, 231, 235],

    tableLineWidth: 0.1,
  })

  doc.save(fileName)
}
