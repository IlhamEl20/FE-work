"use client";

import { useEffect, useState } from "react";

import { CircleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const MAX_ROWS = 200;
const MAX_COLUMNS = 50;

function buildDocHtml(content: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline';"><style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:14px;line-height:1.6;color:#111;background:#fff;padding:24px;max-width:900px;margin:0 auto;}img{max-width:100%;height:auto;}table{border-collapse:collapse;width:100%;}td,th{border:1px solid #ddd;padding:6px 8px;text-align:left;}h1,h2,h3{line-height:1.25;}</style></head><body>${content}</body></html>`;
}

function ErrorState({ title, error }: { title: string; error: string }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
}

export function DocxPreview({ buffer }: { buffer: ArrayBuffer }) {
  const [html, setHtml] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setHtml("");

    const convert = async () => {
      try {
        const mammothModule = await import("mammoth");
        const DOMPurify = (await import("dompurify")).default;
        const mammoth = mammothModule.default ?? mammothModule;
        const result = await mammoth.convertToHtml({ arrayBuffer: buffer });
        if (cancelled) {
          return;
        }

        const clean = DOMPurify.sanitize(result.value, {
          USE_PROFILES: { html: true },
          FORBID_TAGS: [
            "a",
            "base",
            "button",
            "embed",
            "form",
            "iframe",
            "input",
            "link",
            "meta",
            "object",
            "option",
            "script",
            "select",
            "style",
            "textarea",
          ],
          FORBID_ATTR: ["onclick", "onerror", "onfocus", "onload", "onmouseover", "onpointerover", "onwheel"],
          ADD_ATTR: ["style"],
          ADD_DATA_URI_TAGS: ["img"],
        });
        setHtml(buildDocHtml(clean));
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Unable to preview this document.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void convert();
    return () => {
      cancelled = true;
    };
  }, [buffer]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16" role="status">
        <Spinner className="text-muted-foreground" />
        <span className="text-muted-foreground text-sm">Preparing document...</span>
      </div>
    );
  }

  if (error) {
    return <ErrorState title="DOCX preview failed" error={error} />;
  }

  return (
    <iframe
      title="DOCX document preview"
      className="h-[55dvh] w-full rounded-md border bg-white sm:h-[65vh]"
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={html}
    />
  );
}

interface SheetPreview {
  name: string;
  rows: unknown[][];
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "boolean") {
    return value ? "TRUE" : "FALSE";
  }
  return String(value);
}

export function XlsxPreview({ buffer }: { buffer: ArrayBuffer }) {
  const [sheets, setSheets] = useState<SheetPreview[]>([]);
  const [activeSheet, setActiveSheet] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    setSheets([]);
    setActiveSheet("");

    const parse = async () => {
      try {
        const { default: readExcelFile } = await import("read-excel-file/browser");
        const blob = new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
        const parsed = await readExcelFile(blob);
        if (cancelled) {
          return;
        }

        const mapped = parsed.map((sheet) => ({
          name: sheet.sheet,
          rows: sheet.data as unknown[][],
        }));
        setSheets(mapped);
        setActiveSheet(mapped[0]?.name ?? "");
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Unable to preview this spreadsheet.");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void parse();
    return () => {
      cancelled = true;
    };
  }, [buffer]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16" role="status">
        <Spinner className="text-muted-foreground" />
        <span className="text-muted-foreground text-sm">Preparing spreadsheet...</span>
      </div>
    );
  }

  if (error) {
    return <ErrorState title="XLSX preview failed" error={error} />;
  }

  if (sheets.length === 0) {
    return <p className="text-muted-foreground py-10 text-center text-sm">No sheets found in this workbook.</p>;
  }

  const active = sheets.find((sheet) => sheet.name === activeSheet) ?? sheets[0];
  const rows = active.rows.slice(0, MAX_ROWS);
  const totalColumns = active.rows.reduce((max, row) => Math.max(max, row.length), 0);
  const columnCount = Math.min(totalColumns, MAX_COLUMNS);
  const headerRow = rows[0] ?? [];
  const bodyRows = rows.slice(1);
  const truncated = active.rows.length > MAX_ROWS || totalColumns > MAX_COLUMNS;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        {sheets.length > 1 && (
          <Select value={activeSheet} onValueChange={setActiveSheet}>
            <SelectTrigger size="sm" className="w-full sm:w-56">
              <SelectValue placeholder="Select sheet" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {sheets.map((sheet) => (
                  <SelectItem key={sheet.name} value={sheet.name}>
                    {sheet.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
        <span className="text-muted-foreground text-xs">
          {active.rows.length} rows, {columnCount} of {totalColumns} columns
        </span>
      </div>

      {active.rows.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">This sheet is empty.</p>
      ) : (
        <div className="max-h-[55dvh] w-full min-w-0 overflow-auto rounded-md border bg-white sm:max-h-[65vh]">
          <Table>
            <TableHeader className="bg-muted/50 sticky top-0">
              <TableRow>
                {Array.from({ length: columnCount }, (_, index) => (
                  <TableHead key={`header-${index}`} className="text-foreground min-w-24 text-xs">
                    {formatCell(headerRow[index])}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {bodyRows.map((row, rowIndex) => (
                <TableRow key={`row-${rowIndex}`}>
                  {Array.from({ length: columnCount }, (_, columnIndex) => (
                    <TableCell
                      key={`cell-${rowIndex}-${columnIndex}`}
                      className="text-foreground max-w-64 truncate text-xs"
                    >
                      {formatCell(row[columnIndex])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {truncated && (
        <p className="text-muted-foreground text-xs">
          Preview is limited to {MAX_ROWS} rows and {MAX_COLUMNS} columns.
        </p>
      )}
    </div>
  );
}
