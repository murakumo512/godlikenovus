"use client";

import { useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import {
  autoMapColumns,
  downloadTemplateExcel,
  exportMultiSheetsToExcel,
  exportRowsToCsv,
  exportRowsToExcel,
  ParsedWorkbook,
  parseSpreadsheetFile,
  TargetFieldDef,
} from "@/lib/spreadsheet";

export interface MappedImportRow {
  fields: Record<string, string>;
  customAnswers: { label: string; value: string }[];
}

export function AdminSpreadsheetToolbar({
  title,
  sheetName,
  filePrefix,
  targetFields,
  getExportRows,
  getExportSheets,
  onImportRows,
  allowCustomFields = true,
  readOnly = false,
  extraImportControls,
}: {
  title: string;
  sheetName: string;
  filePrefix: string;
  targetFields: TargetFieldDef[];
  getExportRows: () => Record<string, string | number>[];
  getExportSheets?: () => {
    sheetName: string;
    rows: Record<string, string | number>[];
  }[];
  onImportRows?: (rows: MappedImportRow[]) => Promise<{ imported: number }>;
  allowCustomFields?: boolean;
  readOnly?: boolean;
  extraImportControls?: React.ReactNode;
}) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [copiedHeaders, setCopiedHeaders] = useState(false);
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [selectedSheet, setSelectedSheet] = useState("");
  const [headerRowIdx, setHeaderRowIdx] = useState(0);
  const [columnMap, setColumnMap] = useState<Record<number, string>>({});
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const dateStamp = new Date().toISOString().slice(0, 10);

  const handleExportExcel = () => {
    if (getExportSheets) {
      const sheets = getExportSheets();
      exportMultiSheetsToExcel(sheets, `${filePrefix}-${dateStamp}.xlsx`);
      return;
    }
    const rows = getExportRows();
    exportRowsToExcel(rows, sheetName, `${filePrefix}-${dateStamp}.xlsx`);
  };

  const handleExportCsv = () => {
    const rows = getExportRows();
    exportRowsToCsv(rows, `${filePrefix}-${dateStamp}.csv`);
  };

  const handleDownloadTemplate = () => {
    downloadTemplateExcel(
      targetFields,
      `Template ${sheetName}`,
      `template-${filePrefix}.xlsx`
    );
  };

  const applySheetAndHeader = (
    wb: ParsedWorkbook,
    sheet: string,
    hIdx: number
  ) => {
    const grid = wb.sheets[sheet] || [];
    const headers = grid[hIdx] || [];
    setSelectedSheet(sheet);
    setHeaderRowIdx(hIdx);
    setColumnMap(autoMapColumns(headers, targetFields, allowCustomFields));
  };

  const handleFileChange = async (file: File) => {
    setImportError(null);
    setImportSuccess(null);
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.sheetNames.length === 0) {
        setImportError("File Excel/CSV kosong atau tidak memiliki sheet.");
        return;
      }
      setWorkbook(parsed);
      applySheetAndHeader(parsed, parsed.sheetNames[0], 0);
    } catch {
      setImportError(
        "Gagal membaca file. Pastikan format .xlsx, .xls, atau .csv valid."
      );
    }
  };

  const currentGrid = workbook ? workbook.sheets[selectedSheet] || [] : [];
  const headers = currentGrid[headerRowIdx] || [];
  const dataRows = currentGrid
    .slice(headerRowIdx + 1)
    .filter((row) => row.some((cell) => cell.trim() !== ""));

  const buildMappedRows = (): MappedImportRow[] => {
    return dataRows.map((row) => {
      const fields: Record<string, string> = {};
      const customAnswers: { label: string; value: string }[] = [];
      headers.forEach((h, colIdx) => {
        const target = columnMap[colIdx];
        const val = (row[colIdx] || "").trim();
        if (!target || target === "__skip__" || !val) return;
        if (target === "__custom__") {
          customAnswers.push({
            label: h || `Kolom ${colIdx + 1}`,
            value: val,
          });
        } else {
          fields[target] = fields[target] ? `${fields[target]} / ${val}` : val;
        }
      });
      return { fields, customAnswers };
    });
  };

  const handleConfirmImport = async () => {
    if (!onImportRows) return;
    const mapped = buildMappedRows().filter(
      (r) =>
        Object.keys(r.fields).length > 0 || r.customAnswers.length > 0
    );
    if (mapped.length === 0) {
      setImportError(
        "Tidak ada baris valid untuk di-import. Cek mapping kolom terlebih dahulu."
      );
      return;
    }
    setImporting(true);
    setImportError(null);
    try {
      const res = await onImportRows(mapped);
      setImportSuccess(`Berhasil mengimport ${res.imported} data ke web!`);
      setTimeout(() => {
        setModalOpen(false);
        setWorkbook(null);
        setImportSuccess(null);
      }, 1100);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : "Gagal mengimport data."
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleExportExcel}
          className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition cursor-pointer"
          title="Download file Excel (.xlsx) rapi dengan lebar kolom otomatis"
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          Export Excel (.xlsx)
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white hover:bg-zinc-100 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition cursor-pointer"
          title="Download CSV UTF-8 untuk Google Sheets"
        >
          <FileText className="w-3.5 h-3.5" />
          Export CSV
        </button>

        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-1.5 rounded-md border border-sky-300 bg-sky-50 hover:bg-sky-100 px-2.5 py-1.5 text-xs font-semibold text-sky-800 transition cursor-pointer"
          title="Download Template Excel (.xlsx) lengkap dengan tanda (*) kolom wajib & sheet Panduan Google Form"
        >
          <Download className="w-3.5 h-3.5" />
          Template Excel
        </button>

        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 text-xs font-semibold text-amber-900 transition cursor-pointer"
          title="Lihat daftar judul cell & tanda (*) wajib untuk menyesuaikan Google Form / Sheets"
        >
          <Info className="w-3.5 h-3.5" />
          Panduan Cell
        </button>

        {!readOnly && onImportRows && (
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setImportSuccess(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
            title="Import Excel/CSV dengan penyesuaian kolom & judul dinamis"
          >
            <Upload className="w-3.5 h-3.5" />
            Import Excel / Sheet
          </button>
        )}
      </div>

      {/* Panduan Cell & Google Form Modal */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setGuideOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-white border border-zinc-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 bg-zinc-50">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-900">
                  Panduan Template Cell &amp; Google Form — {title}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Gunakan judul kolom bertanda{" "}
                  <span className="font-bold text-red-600">WAJIB (*)</span> agar
                  Google Form / Google Sheets otomatis terbaca saat di-import ke
                  web.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <span>
                  Kolom tambahan bebas dari Google Form (mis. SS Follow TikTok,
                  Komitmen, dll.) tetap bisa di-import sebagai{" "}
                  <strong>Field Dinamis</strong>.
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const headerLine = targetFields
                        .map((f) => (f.required ? `${f.label} (*)` : f.label))
                        .join("\t");
                      navigator.clipboard?.writeText(headerLine);
                      setCopiedHeaders(true);
                      setTimeout(() => setCopiedHeaders(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-amber-300 bg-white hover:bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 cursor-pointer"
                  >
                    {copiedHeaders ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        Header Disalin!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Salin Header (Paste ke Sheets)
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="inline-flex items-center gap-1 rounded bg-sky-600 hover:bg-sky-700 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Download .xlsx
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-200 overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-zinc-100 text-zinc-600">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Judul Cell</th>
                      <th className="px-3 py-2 font-semibold">Tanda</th>
                      <th className="px-3 py-2 font-semibold">
                        Auto-Detect Google Form
                      </th>
                      <th className="px-3 py-2 font-semibold">Contoh Isi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {targetFields.map((tf) => (
                      <tr key={tf.key} className="bg-white">
                        <td className="px-3 py-2 font-semibold text-zinc-900">
                          {tf.label}
                          {tf.required && (
                            <span className="text-red-600 ml-1">(*)</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {tf.required ? (
                            <span className="inline-block rounded-full bg-red-100 text-red-700 px-2 py-0.5 text-[10px] font-bold">
                              WAJIB (*)
                            </span>
                          ) : (
                            <span className="inline-block rounded-full bg-zinc-100 text-zinc-600 px-2 py-0.5 text-[10px] font-semibold">
                              Opsional
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-zinc-500">
                          {tf.aliases.join(", ")}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-zinc-700">
                          {tf.example || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-zinc-200 bg-zinc-50 flex justify-end">
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="rounded-md bg-zinc-900 hover:bg-zinc-800 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Column-Mapping Import Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => !importing && setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl bg-white border border-zinc-200 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 bg-zinc-50">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-900">
                  Import Excel / Google Sheets — {title}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Upload file <code>.xlsx</code>, <code>.xls</code>, atau{" "}
                  <code>.csv</code> lalu sesuaikan setiap judul kolom Excel ke
                  field web secara dinamis.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !importing && setModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {extraImportControls && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5">
                  {extraImportControls}
                </div>
              )}

              {/* File Picker + Template Download */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed border-zinc-300 bg-zinc-50/70 p-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-md bg-red-600 hover:bg-red-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {workbook ? "Ganti File Excel/CSV" : "Pilih File Excel / CSV"}
                  </button>
                  <span className="text-xs text-zinc-600">
                    {workbook
                      ? `${workbook.fileName} (${dataRows.length} baris data)`
                      : "Mendukung .xlsx, .xls, dan .csv (Google Forms / Sheets)"}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileChange(f);
                      e.target.value = "";
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white hover:bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Template (.xlsx)
                </button>
              </div>

              {importError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {importError}
                </div>
              )}

              {importSuccess && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  {importSuccess}
                </div>
              )}

              {/* Sheet & Header Row Controls + Dynamic Column Mapper */}
              {workbook && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                        Pilih Sheet
                      </label>
                      <select
                        value={selectedSheet}
                        onChange={(e) =>
                          applySheetAndHeader(workbook, e.target.value, 0)
                        }
                        className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                      >
                        {workbook.sheetNames.map((sn) => (
                          <option key={sn} value={sn}>
                            {sn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                        Baris Judul Kolom (Header Row)
                      </label>
                      <select
                        value={headerRowIdx}
                        onChange={(e) =>
                          applySheetAndHeader(
                            workbook,
                            selectedSheet,
                            Number(e.target.value)
                          )
                        }
                        className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                      >
                        {currentGrid.slice(0, 6).map((row, idx) => (
                          <option key={idx} value={idx}>
                            Baris {idx + 1} —{" "}
                            {row.filter(Boolean).slice(0, 3).join(" | ").slice(0, 50) ||
                              "(kosong)"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Per-Column Mapping Table */}
                  <div>
                    <div className="text-xs font-bold text-zinc-900 mb-1.5">
                      Sesuaikan Mapping Kolom Excel &rarr; Field Web
                    </div>
                    <div className="rounded-lg border border-zinc-200 overflow-hidden">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-zinc-100 text-zinc-600">
                          <tr>
                            <th className="px-3 py-2 font-semibold">
                              Judul Kolom di Excel
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              Contoh Isi Cell (Baris 1)
                            </th>
                            <th className="px-3 py-2 font-semibold">
                              Dipetakan ke Field Web
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200">
                          {headers.map((h, idx) => {
                            const sample = dataRows[0]?.[idx] || "—";
                            const mappedVal = columnMap[idx] || "__skip__";
                            return (
                              <tr key={idx} className="bg-white">
                                <td className="px-3 py-2 font-semibold text-zinc-900">
                                  {h || (
                                    <span className="text-zinc-400 italic">
                                      Kolom #{idx + 1}
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-zinc-500 max-w-[200px] truncate">
                                  {sample}
                                </td>
                                <td className="px-3 py-2">
                                  <select
                                    value={mappedVal}
                                    onChange={(e) =>
                                      setColumnMap((prev) => ({
                                        ...prev,
                                        [idx]: e.target.value,
                                      }))
                                    }
                                    className={`w-full rounded border px-2 py-1 text-xs ${
                                      mappedVal === "__skip__"
                                        ? "border-zinc-200 bg-zinc-50 text-zinc-500"
                                        : mappedVal === "__custom__"
                                        ? "border-amber-300 bg-amber-50 text-amber-900 font-medium"
                                        : "border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold"
                                    }`}
                                  >
                                    <option value="__skip__">
                                      — Abaikan (Skip) —
                                    </option>
                                    {targetFields.map((tf) => (
                                      <option key={tf.key} value={tf.key}>
                                        {tf.label}
                                        {tf.required ? " *" : ""}
                                      </option>
                                    ))}
                                    {allowCustomFields && (
                                      <option value="__custom__">
                                        + Simpan sbg Field Dinamis (&ldquo;
                                        {h || `Kolom ${idx + 1}`}&rdquo;)
                                      </option>
                                    )}
                                  </select>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Live Preview (first 3 rows) */}
                  {dataRows.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-zinc-900 mb-1.5">
                        Preview Data ({Math.min(3, dataRows.length)} dari{" "}
                        {dataRows.length} baris)
                      </div>
                      <div className="rounded-lg border border-zinc-200 overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead className="bg-zinc-50 text-zinc-600">
                            <tr>
                              {headers.map((h, i) =>
                                columnMap[i] && columnMap[i] !== "__skip__" ? (
                                  <th
                                    key={i}
                                    className="px-2.5 py-1.5 font-semibold whitespace-nowrap border-b border-zinc-200"
                                  >
                                    {columnMap[i] === "__custom__"
                                      ? `[Dynamic] ${h}`
                                      : targetFields.find(
                                          (t) => t.key === columnMap[i]
                                        )?.label || columnMap[i]}
                                  </th>
                                ) : null
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100">
                            {dataRows.slice(0, 3).map((row, rIdx) => (
                              <tr key={rIdx}>
                                {headers.map((_, cIdx) =>
                                  columnMap[cIdx] &&
                                  columnMap[cIdx] !== "__skip__" ? (
                                    <td
                                      key={cIdx}
                                      className="px-2.5 py-1.5 text-zinc-700 max-w-[180px] truncate"
                                    >
                                      {row[cIdx] || "—"}
                                    </td>
                                  ) : null
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-500">
                {workbook
                  ? `Siap import ${dataRows.length} baris data`
                  : "Pilih file untuk memulai"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => !importing && setModalOpen(false)}
                  className="rounded-md border border-zinc-300 bg-white hover:bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!workbook || dataRows.length === 0 || importing}
                  onClick={handleConfirmImport}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {importing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Mengimport...
                    </>
                  ) : (
                    <>Import {dataRows.length} Data ke Web</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
