"use client";

import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { CustomFieldType, FormFieldConfig } from "@/lib/types";

const FIELD_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: "text", label: "Teks Singkat" },
  { value: "tel", label: "No. WhatsApp / Telp" },
  { value: "textarea", label: "Paragraf / Daftar" },
  { value: "radio", label: "Pilihan (Radio / Pill)" },
  { value: "checkbox", label: "Checkbox Komitmen" },
  { value: "file", label: "Upload Screenshot (File)" },
];

export function AdminFormFieldsEditor({
  title,
  subtitle,
  fields,
  onChange,
  presets,
}: {
  title: string;
  subtitle?: string;
  fields: FormFieldConfig[];
  onChange: (next: FormFieldConfig[]) => void;
  presets?: { label: string; fields: FormFieldConfig[] }[];
}) {
  const addField = () => {
    const newField: FormFieldConfig = {
      id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label: "Pertanyaan Baru",
      placeholder: "Tulis hint / contoh isian di sini...",
      helper: "",
      type: "text",
      required: false,
      options: [],
      enabled: true,
    };
    onChange([...fields, newField]);
  };

  const updateField = (idx: number, patch: Partial<FormFieldConfig>) => {
    const next = [...fields];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChange(next);
  };

  const removeField = (idx: number) => {
    onChange(fields.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-xs font-bold text-zinc-900">{title}</div>
          {subtitle && (
            <p className="text-[11px] text-zinc-500 mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {presets?.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() =>
                onChange(p.fields.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined })))
              }
              className="inline-flex items-center gap-1 rounded border border-zinc-300 bg-white hover:bg-zinc-100 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={addField}
            className="inline-flex items-center gap-1 rounded bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Field
          </button>
        </div>
      </div>

      {fields.length === 0 ? (
        <div className="rounded border border-dashed border-zinc-300 bg-white p-4 text-center text-[11px] text-zinc-500">
          Belum ada field kustom. Klik <strong>Tambah Field</strong> atau muat
          preset di atas untuk mengedit isi &amp; hint form secara bebas.
        </div>
      ) : (
        <div className="space-y-2.5">
          {fields.map((field, idx) => {
            const isEnabled = field.enabled !== false;
            return (
              <div
                key={field.id}
                className={`rounded-md border p-3 space-y-2.5 ${
                  isEnabled
                    ? "border-zinc-200 bg-white"
                    : "border-zinc-200 bg-zinc-100/80 opacity-65"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-zinc-500">
                      #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(idx, { enabled: !isEnabled })
                      }
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                        isEnabled
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                          : "border-zinc-300 bg-zinc-200 text-zinc-600"
                      }`}
                    >
                      {isEnabled ? (
                        <>
                          <Eye className="w-2.5 h-2.5" /> Tampil
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-2.5 h-2.5" /> Sembunyi
                        </>
                      )}
                    </button>
                    <label className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(field.required)}
                        onChange={(e) =>
                          updateField(idx, { required: e.target.checked })
                        }
                        className="rounded border-zinc-300"
                      />
                      Wajib (*)
                    </label>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveField(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                      title="Naik"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveField(idx, 1)}
                      disabled={idx === fields.length - 1}
                      className="p-1 rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 cursor-pointer"
                      title="Turun"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeField(idx)}
                      className="p-1 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                      title="Hapus field"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Label Pertanyaan
                    </label>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) =>
                        updateField(idx, { label: e.target.value })
                      }
                      className="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Tipe Input
                    </label>
                    <select
                      value={field.type}
                      onChange={(e) =>
                        updateField(idx, {
                          type: e.target.value as CustomFieldType,
                        })
                      }
                      className="w-full rounded border border-zinc-300 bg-white px-2 py-1 text-xs text-zinc-900"
                    >
                      {FIELD_TYPES.map((ft) => (
                        <option key={ft.value} value={ft.value}>
                          {ft.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Hint / Placeholder
                    </label>
                    <input
                      type="text"
                      value={field.placeholder || ""}
                      onChange={(e) =>
                        updateField(idx, { placeholder: e.target.value })
                      }
                      placeholder="Contoh isian di dalam kotak..."
                      className="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Keterangan / Helper (di bawah label)
                    </label>
                    <input
                      type="text"
                      value={field.helper || ""}
                      onChange={(e) =>
                        updateField(idx, { helper: e.target.value })
                      }
                      placeholder="Mis. Kode Guild: 184913 / Maks. 10 MB"
                      className="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900"
                    />
                  </div>

                  {field.type === "radio" && (
                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                        Pilihan Opsi (pisahkan dengan koma)
                      </label>
                      <input
                        type="text"
                        value={(field.options || []).join(", ")}
                        onChange={(e) =>
                          updateField(idx, {
                            options: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          })
                        }
                        placeholder="Midlane, Jungle, Clashlane, Roam, Farmlane"
                        className="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900"
                      />
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Link Tombol Sosmed / URL (opsional)
                    </label>
                    <input
                      type="url"
                      value={field.linkUrl || ""}
                      onChange={(e) =>
                        updateField(idx, { linkUrl: e.target.value })
                      }
                      placeholder="https://www.tiktok.com/@godlikenovus"
                      className="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Teks Tombol Link (opsional)
                    </label>
                    <input
                      type="text"
                      value={field.linkLabel || ""}
                      onChange={(e) =>
                        updateField(idx, { linkLabel: e.target.value })
                      }
                      placeholder="Follow @godlikenovus"
                      className="w-full rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-900"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
