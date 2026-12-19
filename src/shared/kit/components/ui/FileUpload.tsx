import { File as FileIcon, ImageIcon, RotateCw, Upload, X } from "lucide-react";
import { useId, useRef, useState, type DragEvent } from "react";

import { cn } from "../../lib/cn";
import { Progress } from "./Progress";

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  /** 0-100 while sending; 100 done. */
  progress: number;
  /** Why it failed, said under it; with `onRetry` it can be sent again. */
  error?: string;
  /** A picture's preview (`URL.createObjectURL`). */
  preview?: string;
}

export interface UploadWords {
  drop: string;
  browse: string;
  /** What is taken: "JPEG, PNG yoki PDF, 10 MB gacha". */
  rules: string;
  remove: (name: string) => string;
  retry: string;
  /** Said when a file is refused before sending. */
  tooBig: (name: string) => string;
  wrongType: (name: string) => string;
}

const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${String(Math.max(1, Math.round(bytes / 1024)))} KB`);

/**
 * Files in: a place to drop them or press to choose, what is taken said in
 * it, each file checked before anything is sent (type, size), then listed
 * with its preview, its progress, its failure and a way to try again.
 * The sending is the caller's (`onFiles`), so it fits any storage.
 */
export function FileUpload({
  items,
  onFiles,
  onRemove,
  onRetry,
  accept,
  maxBytes,
  multiple = true,
  words,
  }: {
  items: readonly UploadItem[];
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
  /** MIME types: `["image/jpeg", "image/png", "application/pdf"]`. */
  accept: readonly string[];
  maxBytes: number;
  multiple?: boolean;
  words: UploadWords;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const hint = useId();
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);

  const take = (list: FileList | null) => {
    if (list === null) return;
    const ok: File[] = [];
    const no: string[] = [];
    for (const file of Array.from(list)) {
      if (!accept.includes(file.type)) no.push(words.wrongType(file.name));
      else if (file.size > maxBytes) no.push(words.tooBig(file.name));
      else ok.push(file);
    }
    setRefused(no);
    if (ok.length > 0) onFiles(multiple ? ok : ok.slice(0, 1));
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    take(event.dataTransfer.files);
  };

  return (
    <div>
      <button
        type="button"
        aria-describedby={hint}
        onClick={() => input.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => {
          setOver(false);
        }}
        onDrop={drop}
      >
        <span aria-hidden="true">
          <Upload size={17} />
        </span>
        <span>
          {words.drop} <span>{words.browse}</span>
        </span>
        <span id={hint}>
          {words.rules}
        </span>
      </button>
      <input
        ref={input}
        type="file"
        accept={accept.join(",")}
        multiple={multiple}
        onChange={(event) => {
          take(event.target.files);
          event.target.value = "";
        }}
        tabIndex={-1}
        aria-hidden="true"
      />
      {refused.length > 0 && (
        <ul role="alert">
          {refused.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <span aria-hidden="true">
                {item.preview !== undefined ? <img src={item.preview} alt="" /> : /\.(png|jpe?g|webp)$/i.test(item.name) ? <ImageIcon size={16} /> : <FileIcon size={16} />}
              </span>
              <span>
                <span>
                  <span>{item.name}</span>
                  <span>{item.progress < 100 && item.error === undefined ? `${String(item.progress)}%` : kb(item.size)}</span>
                </span>
                {item.error !== undefined ? (
                  <span>{item.error}</span>
                ) : (
                  item.progress < 100 && <Progress value={item.progress} label={item.name} size="sm" />
                )}
              </span>
              {item.error !== undefined && onRetry !== undefined && (
                <button type="button" aria-label={`${words.retry}: ${item.name}`} onClick={() => { onRetry(item.id); }}>
                  <RotateCw size={14} aria-hidden="true" />
                </button>
              )}
              <button type="button" aria-label={words.remove(item.name)} onClick={() => { onRemove(item.id); }}>
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
