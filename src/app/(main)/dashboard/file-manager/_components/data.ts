import { format, formatDistanceToNow } from "date-fns";
import { File, FileArchive, FileChartColumn, FileImage, FileText } from "lucide-react";

export type FileKind = "document" | "spreadsheet" | "design" | "pdf" | "archive";
export type FileManagerView = "grid" | "list";

export const fileIcons = {
  archive: FileArchive,
  design: FileImage,
  document: FileText,
  pdf: File,
  spreadsheet: FileChartColumn,
} satisfies Record<FileKind, typeof File>;

export const fileKindLabels: Record<FileKind, string> = {
  archive: "Archive",
  design: "Design",
  document: "Document",
  pdf: "PDF",
  spreadsheet: "Spreadsheet",
};

const extensionKinds: Record<string, FileKind> = {
  "7z": "archive",
  csv: "spreadsheet",
  fig: "design",
  gif: "design",
  gz: "archive",
  jpeg: "design",
  jpg: "design",
  odp: "document",
  ods: "spreadsheet",
  odt: "document",
  pdf: "pdf",
  png: "design",
  ppt: "document",
  pptx: "document",
  rar: "archive",
  tar: "archive",
  webp: "design",
  xls: "spreadsheet",
  xlsx: "spreadsheet",
  zip: "archive",
};

export function fileKindFromName(name: string, contentType?: string): FileKind {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  const byExtension = extensionKinds[extension];
  if (byExtension) {
    return byExtension;
  }

  if (contentType?.startsWith("image/")) {
    return "design";
  }
  if (contentType === "application/pdf") {
    return "pdf";
  }
  if (contentType?.includes("spreadsheet") || contentType?.includes("csv")) {
    return "spreadsheet";
  }
  if (contentType?.includes("zip") || contentType?.includes("compressed") || contentType?.includes("archive")) {
    return "archive";
  }
  return "document";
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
