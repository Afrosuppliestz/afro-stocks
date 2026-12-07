"use client";

export default function ExportButtons({ rows, filename = "export" }) {
  async function exportExcel() {
    const XLSX = await import("xlsx");
    const sheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Data");
    XLSX.writeFile(workbook, `${filename}.xlsx`);
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={exportExcel}
        className="rounded-lg border border-line-strong px-2 py-1 text-xs text-muted"
      >
        Export Excel
      </button>
      <button
        onClick={() => window.print()}
        className="rounded-lg border border-line-strong px-2 py-1 text-xs text-muted"
      >
        Export PDF
      </button>
    </div>
  );
}
