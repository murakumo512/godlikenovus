import * as XLSX from "xlsx";

export interface TargetFieldDef {
  key: string;
  label: string;
  required?: boolean;
  aliases: string[];
  example?: string;
}

export interface ParsedWorkbook {
  fileName: string;
  sheetNames: string[];
  sheets: Record<string, string[][]>;
}

/** Export array of flat objects to a styled auto-width .xlsx Excel file */
export function exportRowsToExcel(
  rows: Record<string, string | number>[],
  sheetName: string,
  fileName: string
): void {
  exportMultiSheetsToExcel([{ sheetName, rows }], fileName);
}

/** Export multiple sheets (e.g. 1 tab per tournament) into a single .xlsx workbook */
export function exportMultiSheetsToExcel(
  sheets: { sheetName: string; rows: Record<string, string | number>[] }[],
  fileName: string
): void {
  const wb = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  const list =
    sheets.length > 0
      ? sheets
      : [{ sheetName: "Data", rows: [{ Info: "Belum ada data" }] }];

  list.forEach((s, idx) => {
    const safeRows =
      s.rows.length > 0 ? s.rows : [{ Info: "Belum ada data pendaftar" }];
    const ws = XLSX.utils.json_to_sheet(safeRows);

    const headers = Object.keys(safeRows[0] || {});
    ws["!cols"] = headers.map((h) => {
      let maxLen = h.length;
      for (const r of safeRows) {
        const val = String(r[h] ?? "");
        const firstLine = val.split("\n")[0] || "";
        if (firstLine.length > maxLen) maxLen = firstLine.length;
      }
      return { wch: Math.min(Math.max(maxLen + 3, 12), 48) };
    });

    const base =
      s.sheetName
        .replace(/[\\/?*[\]:]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 27) || `Sheet ${idx + 1}`;
    let finalName = base;
    let counter = 2;
    while (usedNames.has(finalName.toLowerCase())) {
      finalName = `${base.slice(0, 25)} ${counter++}`;
    }
    usedNames.add(finalName.toLowerCase());
    XLSX.utils.book_append_sheet(wb, ws, finalName);
  });

  XLSX.writeFile(wb, fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`);
}

/** Export array of flat objects to UTF-8 BOM CSV (Google Sheets & Excel friendly) */
export function exportRowsToCsv(
  rows: Record<string, string | number>[],
  fileName: string
): void {
  const safeRows = rows.length > 0 ? rows : [{ Info: "Belum ada data" }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  const csv = "\uFEFF" + XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName.endsWith(".csv") ? fileName : `${fileName}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Download a clean 2-sheet .xlsx template with (*) required markers + Google Form cell guide */
export function downloadTemplateExcel(
  fields: TargetFieldDef[],
  sheetName: string,
  fileName: string
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Data Import (Row 1 = Headers with (*) markers, Row 2 = Example)
  const exampleRow: Record<string, string> = {};
  for (const f of fields) {
    const header = f.required ? `${f.label} (*)` : f.label;
    exampleRow[header] = f.example || "";
  }
  const wsData = XLSX.utils.json_to_sheet([exampleRow]);
  const dataHeaders = Object.keys(exampleRow);
  wsData["!cols"] = dataHeaders.map((h) => ({
    wch: Math.min(Math.max(h.length + 4, (exampleRow[h] || "").length + 4, 16), 44),
  }));
  const cleanSheet =
    sheetName.slice(0, 31).replace(/[\\/?*[\]]/g, "") || "Data Import";
  XLSX.utils.book_append_sheet(wb, wsData, cleanSheet);

  // Sheet 2: Panduan Cell & Google Form
  const guideRows: Record<string, string>[] = fields.map((f, idx) => ({
    "No": String(idx + 1),
    "Judul Kolom / Cell": f.required ? `${f.label} (*)` : f.label,
    "Status": f.required ? "WAJIB (*)" : "Opsional",
    "Judul Alternatif (Auto-Detect Google Form)": f.aliases.join(", "),
    "Contoh Isi Cell": f.example || "-",
    "Keterangan": f.required
      ? "Wajib diisi agar data terbaca rapi di web"
      : "Boleh dikosongkan jika tidak diperlukan",
  }));
  guideRows.push({
    "No": "+",
    "Judul Kolom / Cell": "[Kolom Bebas / Tambahan dari Google Form]",
    "Status": "DINAMIS (Otomatis)",
    "Judul Alternatif (Auto-Detect Google Form)":
      "Mis. SS Follow TikTok, Asal Kota, Komitmen, dll.",
    "Contoh Isi Cell": "Isi bebas / link screenshot",
    "Keterangan":
      "Kolom di luar daftar di atas otomatis ditawarkan sebagai Field Dinamis saat Import di Admin!",
  });

  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide["!cols"] = [
    { wch: 6 },
    { wch: 30 },
    { wch: 18 },
    { wch: 38 },
    { wch: 28 },
    { wch: 46 },
  ];
  XLSX.utils.book_append_sheet(wb, wsGuide, "Panduan Cell GoogleForm");

  XLSX.writeFile(wb, fileName.endsWith(".xlsx") ? fileName : `${fileName}.xlsx`);
}

/** Parse any uploaded .xlsx, .xls, or .csv file into 2D string grids per sheet */
export async function parseSpreadsheetFile(
  file: File
): Promise<ParsedWorkbook> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", raw: false });
  const sheets: Record<string, string[][]> = {};
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    const grid = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: "",
      blankrows: false,
    });
    sheets[name] = grid.map((row) =>
      (Array.isArray(row) ? row : []).map((cell) =>
        cell === null || cell === undefined ? "" : String(cell).trim()
      )
    );
  }
  return {
    fileName: file.name,
    sheetNames: wb.SheetNames,
    sheets,
  };
}

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Automatically guesses mapping from each Excel column index -> target field key,
 * "__custom__" (preserve as dynamic custom answer), or "__skip__".
 */
export function autoMapColumns(
  headers: string[],
  fields: TargetFieldDef[],
  allowCustomFields = true
): Record<number, string> {
  const mapping: Record<number, string> = {};
  const usedKeys = new Set<string>();

  headers.forEach((rawHeader, idx) => {
    const norm = normalizeHeader(rawHeader);
    if (!norm) {
      mapping[idx] = "__skip__";
      return;
    }

    // Pass 1: exact match on label or alias
    let matchedKey: string | null = null;
    for (const f of fields) {
      if (usedKeys.has(f.key)) continue;
      const candidates = [f.key, f.label, ...f.aliases].map(normalizeHeader);
      if (candidates.includes(norm)) {
        matchedKey = f.key;
        break;
      }
    }

    // Pass 2: substring match
    if (!matchedKey) {
      for (const f of fields) {
        if (usedKeys.has(f.key)) continue;
        const candidates = [f.label, ...f.aliases].map(normalizeHeader);
        if (
          candidates.some(
            (c) => c.length >= 3 && (norm.includes(c) || c.includes(norm))
          )
        ) {
          matchedKey = f.key;
          break;
        }
      }
    }

    if (matchedKey) {
      usedKeys.add(matchedKey);
      mapping[idx] = matchedKey;
    } else if (
      norm === "timestamp" ||
      norm === "waktu" ||
      norm === "no" ||
      norm === "no."
    ) {
      mapping[idx] = "__skip__";
    } else {
      mapping[idx] = allowCustomFields ? "__custom__" : "__skip__";
    }
  });

  return mapping;
}
