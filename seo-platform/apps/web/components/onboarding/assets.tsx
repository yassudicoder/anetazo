"use client";

// Assets & Templates step: drag-and-drop (or Browse) upload of image templates and blog templates, up to 15 each.
// Every file shows its own upload status, uploaded files show a preview, can be removed or replaced, and the
// server re-checks type, size and content. Files belong to the active workspace (project) only.
import { CloudUpload, FileText, Loader2, RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { cn } from "@/components/ui";
import { useDeleteAsset, useUploadAsset } from "@/lib/autoseo-api";
import type { WorkspaceAsset } from "@/lib/autoseo-types";
import { errorMessage } from "@/lib/api";

const ACCEPT = {
  image_template: { accept: "image/jpeg,image/png,image/webp", exts: ["jpg", "jpeg", "png", "webp"], label: "JPG, PNG, WebP" },
  blog_template: { accept: ".doc,.docx,.pdf,.html,.htm,.txt,.md", exts: ["doc", "docx", "pdf", "html", "htm", "txt", "md"], label: "DOC, DOCX, PDF, HTML (also TXT, MD)" },
  brand_logo: { accept: "image/jpeg,image/png,image/webp", exts: ["jpg", "jpeg", "png", "webp"], label: "PNG, JPG, WebP" },
} as const;
type UploadKind = keyof typeof ACCEPT;
const MAX_BYTES = 5 * 1024 * 1024;

interface Job {
  id: number;
  name: string;
  state: "queued" | "uploading" | "done" | "error";
  error?: string;
}

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",", 2)[1] ?? "");
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/** Preview pictures are loaded from this site's own /api proxy, whatever host the API reports for them. */
function previewSrc(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url, window.location.origin);
    return u.pathname + u.search;
  } catch {
    return url;
  }
}

const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
let jobSeq = 0;

export function AssetUploader({ kind, items, max, disabledReason }: { kind: UploadKind; items: WorkspaceAsset[]; max: number; disabledReason?: string | null }) {
  const upload = useUploadAsset();
  const remove = useDeleteAsset();
  const input = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replacing = useRef<WorkspaceAsset | null>(null);
  const [over, setOver] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const room = Math.max(0, max - items.length);
  const blocked = disabledReason ?? (room === 0 ? `Limit of ${max} files reached: remove one first` : null);
  const cfg = ACCEPT[kind];
  const patch = (id: number, p: Partial<Job>) => setJobs((j) => j.map((x) => (x.id === id ? { ...x, ...p } : x)));

  /** Check one file before sending it; the server checks again. */
  const precheck = (f: File): string | null => {
    if (!cfg.exts.includes(extOf(f.name) as never)) return `${f.name}: not a supported type (${cfg.label})`;
    if (f.size > MAX_BYTES) return `${f.name} is larger than 5 MB`;
    if (f.size === 0) return `${f.name} is empty`;
    return null;
  };

  const sendOne = async (f: File, job: Job) => {
    patch(job.id, { state: "uploading" });
    try {
      const bad = precheck(f);
      if (bad) throw new Error(bad);
      await upload.mutateAsync({ kind, filename: f.name, content_type: f.type, data_base64: await readBase64(f) });
      patch(job.id, { state: "done" });
      return true;
    } catch (e) {
      patch(job.id, { state: "error", error: e instanceof Error && !("status" in e) ? e.message : errorMessage(e) });
      return false;
    } finally {
      window.setTimeout(() => setJobs((j) => j.filter((x) => x.id !== job.id || x.state === "error")), 2500);
    }
  };

  const send = async (files: File[], replace?: WorkspaceAsset) => {
    if (disabledReason) return;
    const free = replace ? Math.max(room, 1) : room;
    const take = files.slice(0, replace ? 1 : free);
    const extra: string[] = [];
    if (!replace && files.length > free) extra.push(`Only ${free} more file(s) fit (maximum ${max}); ${files.length - free} left out.`);
    setNotes(extra);
    const queued: Job[] = take.map((f) => ({ id: ++jobSeq, name: f.name, state: "queued" }));
    setJobs((j) => [...j.filter((x) => x.state === "error"), ...queued]);
    // replacing at the limit: free the slot first, otherwise upload first so a failed upload never loses the old file
    if (replace && room === 0) await remove.mutateAsync(replace.id).catch(() => undefined);
    let okAll = true;
    for (let i = 0; i < take.length; i++) okAll = (await sendOne(take[i], queued[i])) && okAll;
    if (replace && room > 0 && okAll) await remove.mutateAsync(replace.id).catch(() => undefined);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!blocked) void send(Array.from(e.dataTransfer.files));
  };

  const active = jobs.filter((j) => j.state === "queued" || j.state === "uploading").length;
  const doneNow = jobs.filter((j) => j.state === "done").length;
  const pct = jobs.length ? Math.round(((jobs.length - active) / jobs.length) * 100) : 0;

  return (
    <div>
      <div className="grid gap-3 md:grid-cols-[minmax(220px,300px)_minmax(0,1fr)]">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!blocked) setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
          disabled={Boolean(blocked)}
          title={blocked ?? undefined}
          className={cn(
            "flex min-h-[132px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition-all",
            over ? "scale-[1.01] border-accent bg-accent-soft" : "border-line-strong bg-surface-2/50 hover:border-accent/60",
            blocked && "cursor-not-allowed opacity-60",
          )}
        >
          {active > 0 ? <Loader2 className="size-6 animate-spin text-accent" /> : <CloudUpload className={cn("size-7 text-accent", over && "as-float")} />}
          <span className="text-[12.5px] text-ink">
            {active > 0 ? (
              `Uploading… ${active} left`
            ) : (
              <>
                Drag &amp; drop files here or <span className="font-semibold text-accent underline">Browse</span>
              </>
            )}
          </span>
          <span className="text-[11px] text-muted">Supports {cfg.label}</span>
          <span className="text-[11px] text-muted">Up to {max} files · 5 MB each</span>
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept={cfg.accept}
          className="hidden"
          onChange={(e) => {
            void send(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <input
          ref={replaceInput}
          type="file"
          accept={cfg.accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            const old = replacing.current;
            if (f && old) void send([f], old);
            replacing.current = null;
            e.target.value = "";
          }}
        />
        {items.length ? (
          <ul className="flex min-w-0 flex-wrap content-start gap-2.5">
            {items.map((a) => (
              <li key={a.id} className="w-[92px]">
                <div className="relative size-[92px] overflow-hidden rounded-xl border border-line bg-surface shadow-sm" title={a.title ?? a.filename}>
                  {kind !== "blog_template" && a.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={previewSrc(a.url)} alt={a.filename} loading="lazy" className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-1 p-1.5 text-center">
                      <FileText className="size-6 text-accent" />
                      <span className="rounded bg-accent-soft px-1 text-[9px] font-bold text-accent uppercase">{extOf(a.filename)}</span>
                      <span className="line-clamp-2 text-[9.5px] leading-tight text-ink-2">{a.title || a.filename}</span>
                    </div>
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <span className="min-w-0 truncate text-[10.5px] text-muted">{a.filename}</span>
                  {!disabledReason ? (
                    <span className="flex shrink-0 gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          replacing.current = a;
                          replaceInput.current?.click();
                        }}
                        className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-accent"
                        aria-label={`Replace ${a.filename}`}
                        title="Replace"
                      >
                        <RefreshCw className="size-3" />
                      </button>
                      <button type="button" onClick={() => remove.mutate(a.id)} className="rounded-md p-1 text-muted hover:bg-bad-soft hover:text-bad" aria-label={`Remove ${a.filename}`} title="Remove">
                        <Trash2 className="size-3" />
                      </button>
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="self-center text-[12.5px] text-muted">Nothing uploaded yet.</p>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <span className={cn("font-semibold tabular", items.length >= 10 ? "text-ok" : "text-ink-2")}>
          {items.length}/{max} uploaded
        </span>
        <span className="text-muted">{items.length >= 10 ? "Great: enough for the agents to learn your style." : "10–15 files recommended for best results."}</span>
      </div>

      {jobs.length ? (
        <div className="mt-2 space-y-1.5 rounded-xl border border-line bg-surface-2/50 p-3" aria-live="polite">
          {active > 0 ? (
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Upload progress">
              <div className="as-progress h-full rounded-full" style={{ width: `${Math.max(8, pct)}%` }} />
            </div>
          ) : null}
          {jobs.filter((j) => j.state !== "done" || jobs.length <= 4).map((j) => (
            <p key={j.id} className={cn("flex items-center gap-2 text-[12px]", j.state === "error" ? "text-bad" : "text-ink-2")}>
              {j.state === "error" ? <TriangleAlert className="size-3.5 shrink-0" /> : j.state === "done" ? <span className="text-ok">✓</span> : <Loader2 className="size-3.5 shrink-0 animate-spin text-accent" />}
              <span className="min-w-0 flex-1 truncate">{j.state === "error" ? j.error : j.name}</span>
              <span className="shrink-0 text-muted">{j.state === "queued" ? "waiting" : j.state === "uploading" ? "uploading" : j.state === "done" ? "uploaded" : ""}</span>
              {j.state === "error" ? (
                <button type="button" className="shrink-0 text-muted underline hover:text-ink" onClick={() => setJobs((x) => x.filter((y) => y.id !== j.id))}>
                  dismiss
                </button>
              ) : null}
            </p>
          ))}
          {doneNow && !active ? <p className="text-[12px] font-medium text-ok">{doneNow} file{doneNow === 1 ? "" : "s"} uploaded.</p> : null}
        </div>
      ) : null}
      {notes.length ? (
        <ul className="mt-2 space-y-0.5 text-[12px] text-warn">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
