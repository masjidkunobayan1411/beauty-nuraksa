export interface ExcelSheetColumn {
  header: string;
  key: string;
  width?: number;
  isCurrency?: boolean;
}

export async function exportReportToExcel(options: {
  fileName: string;
  sheetName: string;
  reportTitle: string;
  periodLabel: string;
  summaryRows: Array<{ label: string; value: string | number }>;
  columns: ExcelSheetColumn[];
  rows: Array<Record<string, unknown>>;
}): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Sistem Informasi Wisata Tahura Nuraksa';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(options.sheetName.slice(0, 31));

  sheet.addRow(['TAHURA NURAKSA, LOMBOK BARAT, NUSA TENGGARA BARAT']);
  sheet.addRow([options.reportTitle]);
  sheet.addRow([`Periode: ${options.periodLabel} | Zona Waktu: Asia/Makassar (WITA)`]);
  sheet.addRow([]);

  sheet.getRow(1).font = { bold: true, size: 13 };
  sheet.getRow(2).font = { bold: true, size: 11 };

  if (options.summaryRows.length > 0) {
    sheet.addRow(['RINGKASAN']);
    options.summaryRows.forEach((s) => {
      sheet.addRow([s.label, s.value]);
    });
    sheet.addRow([]);
  }

  const headerRow = sheet.addRow(options.columns.map((c) => c.header));
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF062B43' },
    };
  });

  options.rows.forEach((r) => {
    const added = sheet.addRow(options.columns.map((c) => r[c.key] ?? ''));
    options.columns.forEach((c, idx) => {
      if (c.isCurrency) {
        const cell = added.getCell(idx + 1);
        cell.numFmt = '"Rp"#,##0';
      }
    });
  });

  options.columns.forEach((c, idx) => {
    sheet.getColumn(idx + 1).width = c.width || 22;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = options.fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
