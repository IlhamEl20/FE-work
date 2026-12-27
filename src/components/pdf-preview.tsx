"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ChevronLeft, ChevronRight, CircleAlert, Scan, ZoomIn, ZoomOut } from "lucide-react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

interface PdfPreviewProps {
  buffer: ArrayBuffer;
  fileName: string;
}

const MIN_MANUAL_SCALE = 0.25;
const MAX_MANUAL_SCALE = 3;
const MAX_DEVICE_PIXEL_RATIO = 2;
const ASSET_BASE = "/pdfjs/";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function isCancellation(cause: unknown): boolean {
  return cause instanceof Error && cause.name === "RenderingCancelledException";
}

function pdfErrorMessage(cause: unknown): string {
  if (cause instanceof Error) {
    if (cause.name === "PasswordException") {
      return "This PDF is password protected and cannot be previewed.";
    }
    if (cause.name === "InvalidPDFException") {
      return "This PDF is invalid or corrupted.";
    }
    if (cause.message.trim()) {
      return cause.message;
    }
  }
  return "Unable to load this PDF.";
}

export function PdfPreview({ buffer, fileName }: PdfPreviewProps) {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [scaleMode, setScaleMode] = useState<"fit" | "manual">("fit");
  const [manualScale, setManualScale] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);
  const [isLoadingDocument, setIsLoadingDocument] = useState(true);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const fitScaleRef = useRef(1);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    let loadedDocument: PDFDocumentProxy | null = null;

    setDocument(null);
    setPageCount(0);
    setPageNumber(1);
    setPageInput("1");
    setScaleMode("fit");
    setManualScale(1);
    setContainerWidth(0);
    setError(null);
    setIsLoadingDocument(true);
    setIsRendering(false);

    const load = async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        if (cancelled) {
          return;
        }
        pdfjs.GlobalWorkerOptions.workerSrc = `${ASSET_BASE}pdf.worker.min.mjs`;
        loadingTask = pdfjs.getDocument({
          data: new Uint8Array(buffer),
          cMapUrl: `${ASSET_BASE}cmaps/`,
          cMapPacked: true,
          iccUrl: `${ASSET_BASE}iccs/`,
          standardFontDataUrl: `${ASSET_BASE}standard_fonts/`,
          wasmUrl: `${ASSET_BASE}wasm/`,
        });
        loadedDocument = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        setDocument(loadedDocument);
        setPageCount(loadedDocument.numPages);
        setPageNumber(1);
        setPageInput("1");
        setIsLoadingDocument(false);
      } catch (cause) {
        if (cancelled) {
          return;
        }
        setError(pdfErrorMessage(cause));
        setIsLoadingDocument(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [buffer]);

  useEffect(() => {
    if (!document || error || isLoadingDocument) {
      return;
    }
    const element = scrollRef.current;
    if (!element) {
      return;
    }

    const updateWidth = () => {
      const styles = window.getComputedStyle(element);
      const horizontalPadding = Number.parseFloat(styles.paddingLeft) + Number.parseFloat(styles.paddingRight);
      setContainerWidth(Math.max(1, Math.floor(element.clientWidth - horizontalPadding)));
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    window.addEventListener("resize", updateWidth);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateWidth);
    };
  }, [document, error, isLoadingDocument]);

  useEffect(() => {
    if (!document || containerWidth <= 0) {
      return;
    }

    let cancelled = false;
    let page: PDFPageProxy | null = null;
    let activeTask: RenderTask | null = null;
    setIsRendering(true);
    setError(null);

    const render = async () => {
      try {
        const nextPage = await document.getPage(pageNumber);
        if (cancelled) {
          nextPage.cleanup();
          return;
        }
        page = nextPage;

        const unscaledViewport = nextPage.getViewport({ scale: 1 });
        const fitScale = containerWidth / unscaledViewport.width;
        fitScaleRef.current = fitScale;
        const scale = scaleMode === "fit" ? fitScale : manualScale;
        const viewport = nextPage.getViewport({ scale: scale });
        const canvas = canvasRef.current;
        if (!canvas) {
          return;
        }

        const outputScale = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
        canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
        canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const renderTask = nextPage.render({
          canvas,
          viewport,
          transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
          background: "#ffffff",
        });
        activeTask = renderTask;
        renderTaskRef.current = renderTask;
        await renderTask.promise;
        if (!cancelled) {
          setError(null);
        }
      } catch (cause) {
        if (!cancelled && !isCancellation(cause)) {
          setError(pdfErrorMessage(cause));
        }
      } finally {
        if (!cancelled) {
          setIsRendering(false);
        }
        if (page) {
          page.cleanup();
        }
        if (renderTaskRef.current === activeTask) {
          renderTaskRef.current = null;
        }
      }
    };

    void render();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;
    };
  }, [document, pageNumber, scaleMode, manualScale, containerWidth]);

  const goToPage = useCallback(
    (nextPage: number) => {
      if (pageCount <= 0) {
        return;
      }
      const page = clamp(nextPage, 1, pageCount);
      setPageNumber(page);
      setPageInput(String(page));
    },
    [pageCount],
  );

  const commitPageInput = () => {
    const parsed = Number.parseInt(pageInput, 10);
    if (Number.isFinite(parsed)) {
      goToPage(parsed);
    } else {
      setPageInput(String(pageNumber));
    }
  };

  const zoomBy = (factor: number) => {
    const currentScale = scaleMode === "fit" ? fitScaleRef.current : manualScale;
    setScaleMode("manual");
    setManualScale(clamp(currentScale * factor, MIN_MANUAL_SCALE, MAX_MANUAL_SCALE));
  };

  const zoomLabel = scaleMode === "fit" ? "Fit width" : `${Math.round(manualScale * 100)}%`;

  return (
    <div className="flex h-[min(65dvh,calc(100dvh-13rem))] min-h-40 w-full min-w-0 flex-col overflow-hidden rounded-md border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 p-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Previous page"
            disabled={!document || pageNumber <= 1}
            onClick={() => goToPage(pageNumber - 1)}
          >
            <ChevronLeft />
          </Button>
          <div className="flex items-center gap-1 text-xs">
            <Input
              aria-label="Page number"
              className="h-8 w-12 px-1 text-center text-xs"
              inputMode="numeric"
              min={1}
              max={Math.max(1, pageCount)}
              type="number"
              value={pageInput}
              disabled={!document || pageCount <= 0}
              onChange={(event) => setPageInput(event.target.value)}
              onBlur={commitPageInput}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitPageInput();
                }
              }}
            />
            <span className="text-muted-foreground whitespace-nowrap">/ {pageCount > 0 ? pageCount : "–"}</span>
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Next page"
            disabled={!document || pageNumber >= pageCount}
            onClick={() => goToPage(pageNumber + 1)}
          >
            <ChevronRight />
          </Button>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Zoom out"
            disabled={!document}
            onClick={() => zoomBy(0.8)}
          >
            <ZoomOut />
          </Button>
          <span className="text-muted-foreground min-w-14 text-center text-xs tabular-nums">{zoomLabel}</span>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Zoom in"
            disabled={!document}
            onClick={() => zoomBy(1.25)}
          >
            <ZoomIn />
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scaleMode === "fit" ? "secondary" : "outline"}
            disabled={!document}
            onClick={() => setScaleMode("fit")}
          >
            <Scan data-icon="inline-start" />
            Fit
          </Button>
        </div>
      </div>

      <div className="relative min-h-0 min-w-0 flex-1 bg-muted/30">
        {error ? (
          <div className="flex h-full min-h-0 flex-col items-center justify-center gap-2 p-6 text-center">
            <CircleAlert className="text-muted-foreground size-8" aria-hidden="true" />
            <p className="font-medium">PDF preview unavailable</p>
            <p className="text-muted-foreground max-w-md text-sm">{error} Download the file to open it.</p>
          </div>
        ) : isLoadingDocument ? (
          <div className="flex h-full min-h-0 items-center justify-center gap-2" role="status">
            <Spinner className="text-muted-foreground size-6" />
            <span className="text-muted-foreground text-sm">Loading PDF...</span>
          </div>
        ) : (
          <div ref={scrollRef} className="absolute inset-0 overflow-auto p-2 sm:p-3">
            <div className="flex min-h-full w-full justify-center">
              <canvas
                ref={canvasRef}
                role="img"
                aria-label={`${fileName} page ${pageNumber} of ${pageCount}`}
                className="block h-auto max-w-none bg-white shadow-sm"
              />
            </div>
          </div>
        )}

        {isRendering && !isLoadingDocument && !error && (
          <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
            <div className="bg-background/90 text-foreground ring-border/60 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs shadow-sm ring-1 backdrop-blur">
              <Spinner className="size-3.5" />
              Rendering...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
