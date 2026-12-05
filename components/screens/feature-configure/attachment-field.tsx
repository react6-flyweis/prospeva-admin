"use client";

import { useRef, useState } from "react";
import { Download, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formatBytes, readAttachment, type FcAttachment } from "@/lib/feature-configure";

type Props = {
  rules: { allowed: string[]; maxBytes: number; accept: string; help?: string };
  /** The file saved on the request, if any. */
  saved?: { name: string; mime: string; size?: number } | null;
  /** Downloads the saved file; no download button without it. */
  onDownload?: () => Promise<void>;
  picked: FcAttachment | null;
  removed: boolean;
  onPick: (a: FcAttachment | null) => void;
  onRemoveSaved: (removed: boolean) => void;
  disabled?: boolean;
};

/** Optional supporting file: picked here, sent as raw base64 with the request (Feature Controls and workspace sheets). */
export function AttachmentField({ rules, saved, onDownload, picked, removed, onPick, onRemoveSaved, disabled }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  async function pick(file: File | undefined) {
    setError(null);
    if (!file) return;
    try {
      onPick(await readAttachment(file, rules));
    } catch (e) {
      setError((e as Error).message);
      if (input.current) input.current.value = "";
    }
  }

  async function download() {
    if (!onDownload) return;
    setDownloading(true);
    try {
      await onDownload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDownloading(false);
    }
  }

  const showSaved = saved && !removed && !picked;
  return (
    <Field className="form-field" data-invalid={!!error}>
      <FieldLabel htmlFor="fc-attachment" className="font-normal">
        Attachment (optional)
      </FieldLabel>
      {showSaved && (
        <div className="flex items-center gap-2 text-[13px]">
          <Paperclip size={14} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">
            {saved.name}
            {saved.size ? ` (${formatBytes(saved.size)})` : ""}
          </span>
          {onDownload && (
            <Button type="button" variant="ghost" size="sm" onClick={download} disabled={downloading} aria-label={`Download ${saved.name}`}>
              <Download />
            </Button>
          )}
          <Button type="button" variant="ghost" size="sm" onClick={() => onRemoveSaved(true)} disabled={disabled} aria-label={`Remove ${saved.name}`}>
            <X />
          </Button>
        </div>
      )}
      {picked && (
        <div className="flex items-center gap-2 text-[13px]">
          <Paperclip size={14} aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">
            {picked.name} ({formatBytes(picked.size)})
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            aria-label={`Remove ${picked.name}`}
            onClick={() => {
              onPick(null);
              if (input.current) input.current.value = "";
            }}
          >
            <X />
          </Button>
        </div>
      )}
      {!showSaved && !picked && (
        <Input ref={input} id="fc-attachment" type="file" accept={rules.accept} disabled={disabled} onChange={(e) => pick(e.target.files?.[0])} />
      )}
      {removed && !picked && saved && (
        <FieldDescription>
          {saved.name} will be removed when you save.{" "}
          <Button type="button" variant="link" className="h-auto p-0" onClick={() => onRemoveSaved(false)}>
            Keep it
          </Button>
        </FieldDescription>
      )}
      <FieldDescription>{rules.help || `PDF, text, CSV, PNG or JPEG, up to ${formatBytes(rules.maxBytes)}.`}</FieldDescription>
      <FieldError className="form-error" errors={error ? [{ message: error }] : []} />
    </Field>
  );
}
