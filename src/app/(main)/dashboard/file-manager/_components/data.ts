import { format, formatDistanceToNow } from "date-fns";
import {
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
} from "lucide-react";

export type FileKind =
  | "image"
  | "pdf"
  | "presentation"
  | "word"
  | "spreadsheet"
  | "archive"
  | "audio"
  | "video"
  | "text"
  | "other";
export type FileManagerView = "grid" | "list";

export const fileIcons = {
  archive: FileArchive,
  audio: FileAudio,
  image: FileImage,
  other: File,
  pdf: FileText,
  presentation: Presentation,
  spreadsheet: FileSpreadsheet,
  text: FileText,
  video: FileVideo,
  word: FileText,
} satisfies Record<FileKind, typeof File>;

export const fileKindLabels: Record<FileKind, string> = {
  archive: "Archive",
  audio: "Audio",
  image: "Image",
  other: "File",
  pdf: "PDF",
  presentation: "Presentation",
  spreadsheet: "Spreadsheet",
  text: "Text",
  video: "Video",
  word: "Document",
};

export interface FileKindStyle {
  surface: string;
  icon: string;
  badge: string;
}

export const fileKindStyles: Record<FileKind, FileKindStyle> = {
  archive: {
    surface: "bg-amber-500/10",
    icon: "text-amber-600 dark:text-amber-400",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  audio: {
    surface: "bg-pink-500/10",
    icon: "text-pink-600 dark:text-pink-400",
    badge: "bg-pink-500/15 text-pink-700 dark:text-pink-300",
  },
  image: {
    surface: "bg-violet-500/10",
    icon: "text-violet-600 dark:text-violet-400",
    badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  other: {
    surface: "bg-muted/60",
    icon: "text-muted-foreground",
    badge: "bg-muted text-muted-foreground",
  },
  pdf: {
    surface: "bg-red-500/10",
    icon: "text-red-600 dark:text-red-400",
    badge: "bg-red-500/15 text-red-700 dark:text-red-300",
  },
  presentation: {
    surface: "bg-orange-500/10",
    icon: "text-orange-600 dark:text-orange-400",
    badge: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  },
  spreadsheet: {
    surface: "bg-emerald-500/10",
    icon: "text-emerald-600 dark:text-emerald-400",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  text: {
    surface: "bg-slate-500/10",
    icon: "text-slate-600 dark:text-slate-400",
    badge: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
  video: {
    surface: "bg-purple-500/10",
    icon: "text-purple-600 dark:text-purple-400",
    badge: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
  },
  word: {
    surface: "bg-blue-500/10",
    icon: "text-blue-600 dark:text-blue-400",
    badge: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
};

const extensionKinds: Record<string, FileKind> = {
  "7z": "archive",
  aac: "audio",
  avif: "image",
  bmp: "image",
  csv: "spreadsheet",
  doc: "word",
  docx: "word",
  flac: "audio",
  gif: "image",
  gz: "archive",
  jpeg: "image",
  jpg: "image",
  json: "text",
  log: "text",
  m4a: "audio",
  m4v: "video",
  md: "text",
  mkv: "video",
  mov: "video",
  mp3: "audio",
  mp4: "video",
  odp: "presentation",
  ods: "spreadsheet",
  odt: "word",
  ogg: "audio",
  ogv: "video",
  opus: "audio",
  pdf: "pdf",
  png: "image",
  ppt: "presentation",
  pptx: "presentation",
  rar: "archive",
  tar: "archive",
  txt: "text",
  wav: "audio",
  webm: "video",
  webp: "image",
  xls: "spreadsheet",
  xlsx: "spreadsheet",
  xml: "text",
  yaml: "text",
  yml: "text",
  zip: "archive",
};

export function fileExtension(name: string): string {
  const trimmed = name.trim();
  const index = trimmed.lastIndexOf(".");
  if (index <= 0 || index === trimmed.length - 1) {
    return "";
  }
  return trimmed.slice(index + 1).toUpperCase();
}

export function fileKindFromName(name: string, contentType?: string): FileKind {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  const byExtension = extensionKinds[extension];
  if (byExtension) {
    return byExtension;
  }

  if (contentType?.startsWith("image/")) {
    return "image";
  }
  if (contentType === "application/pdf") {
    return "pdf";
  }
  if (contentType?.includes("presentation")) {
    return "presentation";
  }
  if (contentType?.includes("wordprocessing")) {
    return "word";
  }
  if (contentType?.includes("spreadsheet") || contentType?.includes("csv")) {
    return "spreadsheet";
  }
  if (contentType?.startsWith("audio/")) {
    return "audio";
  }
  if (contentType?.startsWith("video/")) {
    return "video";
  }
  if (contentType?.startsWith("text/") || contentType?.includes("json")) {
    return "text";
  }
  if (contentType?.includes("zip") || contentType?.includes("compressed") || contentType?.includes("archive")) {
    return "archive";
  }
  return "other";
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  const digits = exponent === 0 || value >= 10 ? 0 : 1;
  return `${value.toFixed(digits)} ${units[exponent]}`;
}

export function formatTransferRate(bytesPerSecond: number): string {
  if (!Number.isFinite(bytesPerSecond) || bytesPerSecond <= 0) {
    return "0 B/s";
  }
  return `${formatBytes(bytesPerSecond)}/s`;
}

export function formatRelativeDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const age = Date.now() - date.getTime();
  if (age >= 0 && age < 1000 * 60 * 60 * 24 * 7) {
    return formatDistanceToNow(date, { addSuffix: true });
  }
  return format(date, "MMM d, yyyy");
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
