"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Download, FileJson, FileSpreadsheet, Upload } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { useRefreshAll, useTrackers } from "@/hooks/queries";
import { api } from "@/lib/api-client";
import { download } from "@/lib/download";
import { errorMessage } from "@/lib/utils";

interface ImportResult {
  groupsCreated: number;
  trackersCreated: number;
  entriesCreated: number;
  duplicatesSkipped: number;
  errors: string[];
}

export default function DataPage() {
  const trackers = useTrackers();
  const refresh = useRefreshAll();
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [trackerId, setTrackerId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const exportUrl = () => {
    const p = new URLSearchParams({ format });
    if (trackerId !== "") p.set("trackerId", trackerId);
    if (from !== "") p.set("from", new Date(`${from}T00:00:00`).toISOString());
    if (to !== "") p.set("to", new Date(`${to}T23:59:59`).toISOString());
    return `/api/v1/export?${p.toString()}`;
  };

  const importMut = useMutation({
    mutationFn: async (f: File) => {
      const text = await f.text();
      const isCsv = f.name.toLowerCase().endsWith(".csv") || f.type === "text/csv";
      return api.post<ImportResult>("/import", isCsv ? { format: "csv", data: text } : { format: "json", data: JSON.parse(text) as unknown });
    },
    onSuccess: async (r) => {
      setResult(r);
      toast.success(`Imported ${r.entriesCreated} entries`);
      await refresh();
    },
    onError: (e) => toast.error(errorMessage(e, "Import failed")),
  });

  return (
    <>
      <Card>
        <CardHeader title="Export" description="Download a full backup (JSON) or a spreadsheet of entries (CSV)." />
        <div className="space-y-4 p-5 sm:p-6">
          <Segmented
            value={format}
            onChange={setFormat}
            options={[
              { value: "json", label: <><FileJson className="size-4" /> JSON backup</> },
              { value: "csv", label: <><FileSpreadsheet className="size-4" /> CSV</> },
            ]}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Tracker" htmlFor="x-tracker">
              <Select id="x-tracker" value={trackerId} onChange={(e) => setTrackerId(e.target.value)}>
                <option value="">All trackers</option>
                {(trackers.data ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="From" htmlFor="x-from">
              <Input id="x-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="To" htmlFor="x-to">
              <Input id="x-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
          <Button onClick={() => download(exportUrl())}>
            <Download /> Download {format.toUpperCase()}
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader title="Import" description="Restore a JSON backup or import a CSV. Missing trackers are created; duplicates are skipped." />
        <div className="space-y-4 p-5 sm:p-6">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files[0];
              if (f !== undefined) setFile(f);
            }}
            className={`flex w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition ${dragging ? "border-brand bg-brand-soft" : "border-line-strong hover:border-brand/60 hover:bg-input"}`}
          >
            <span className="brand-gradient grid size-12 place-items-center rounded-2xl text-white shadow-glow">
              <Upload className="size-5" />
            </span>
            <span className="font-medium">{file === null ? "Drop a .json or .csv file" : file.name}</span>
            <span className="text-xs text-fg-subtle">{file === null ? "or click to browse" : `${(file.size / 1024).toFixed(1)} KB`}</span>
          </button>
          <input ref={inputRef} type="file" accept=".json,.csv,application/json,text/csv" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <Button disabled={file === null} loading={importMut.isPending} onClick={() => file !== null && importMut.mutate(file)}>
            <Upload /> Import
          </Button>
          {result !== null ? (
            <div className="rounded-2xl bg-input p-4 text-sm">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Entries", result.entriesCreated],
                  ["Trackers", result.trackersCreated],
                  ["Groups", result.groupsCreated],
                  ["Duplicates skipped", result.duplicatesSkipped],
                ].map(([l, v]) => (
                  <div key={l}>
                    <div className="text-xs text-fg-subtle">{l}</div>
                    <div className="text-lg font-semibold tabular">{v}</div>
                  </div>
                ))}
              </div>
              {result.errors.length > 0 ? (
                <ul className="mt-3 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-danger">
                  {result.errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          <details className="text-sm text-fg-muted">
            <summary className="cursor-pointer font-medium text-fg">CSV format</summary>
            <p className="mt-2">
              Columns: <code className="font-mono text-xs">tracker, kind, timestamp, value, note, tags, ended_at, fuel_volume, fuel_unit_price, fuel_odometer, fuel_full_tank, prop.&lt;key&gt;</code>. Only{" "}
              <code className="font-mono text-xs">tracker</code> and <code className="font-mono text-xs">timestamp</code> are required; tags are separated with <code>|</code>.
            </p>
          </details>
        </div>
      </Card>
    </>
  );
}
