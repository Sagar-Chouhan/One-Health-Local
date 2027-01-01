export async function buildWorkbook(sheets) {
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  for (const { name, columns, rows } of sheets) {
    const sheet = book.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.addRow(columns);
    sheet.addRows(rows);
    const header = sheet.getRow(1);
    header.font = { bold: true, color: { argb: "FFFFFFFF" } };
    header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF166534" } };
    header.height = 22;
    sheet.columns.forEach((col, i) => {
      col.width = Math.min(55, Math.max(16, String(columns[i]).length + 4,
        ...rows.slice(0, 100).map(row => String(row[i] ?? "").length + 2)));
      col.alignment = { vertical: "middle", wrapText: true };
    });
    if (rows.length) sheet.autoFilter = { from: "A1", to: { row: 1, column: columns.length } };
  }
  return book.xlsx.writeBuffer();
}

export async function downloadWorkbook(filename, sheets) {
  const bytes = await buildWorkbook(sheets);
  const url = URL.createObjectURL(new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
