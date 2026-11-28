"use client";

import { type DragEvent as ReactDragEvent, type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { cn } from "cn";
import { Upload } from "lucide-react";

import { filesFromDataTransfer, hasDraggedFiles } from "./drop-utils";

interface FileDropSurfaceProps {
  enabled: boolean;
  label: string;
  onFiles: (files: File[]) => void;
  children: ReactNode;
  className?: string;
}

export function FileDropSurface({ enabled, label, onFiles, children, className }: FileDropSurfaceProps) {
  const [active, setActive] = useState(false);
  const leaveTimerRef = useRef<number | null>(null);

  const clearLeaveTimer = useCallback(() => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    clearLeaveTimer();
    setActive(false);
  }, [clearLeaveTimer]);

  useEffect(() => {
    return () => clearLeaveTimer();
  }, [clearLeaveTimer]);

  useEffect(() => {
    if (!active) {
      return;
    }

    const handleWindowDragOver = (event: globalThis.DragEvent) => {
      if (!hasDraggedFiles(event.dataTransfer)) {
        return;
      }
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
      }
    };

    const handleWindowDragLeave = (event: globalThis.DragEvent) => {
      if (!event.relatedTarget) {
        reset();
      }
    };

    window.addEventListener("dragover", handleWindowDragOver);
    window.addEventListener("drop", reset);
    window.addEventListener("dragend", reset);
    window.addEventListener("dragleave", handleWindowDragLeave);
    return () => {
      window.removeEventListener("dragover", handleWindowDragOver);
      window.removeEventListener("drop", reset);
      window.removeEventListener("dragend", reset);
      window.removeEventListener("dragleave", handleWindowDragLeave);
    };
  }, [active, reset]);

  const handleDragEnter = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!enabled || !hasDraggedFiles(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    clearLeaveTimer();
    setActive(true);
  };

  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasDraggedFiles(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    if (enabled) {
      event.dataTransfer.dropEffect = "copy";
    }
  };

  const handleDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!enabled) {
      return;
    }
    const relatedTarget = event.relatedTarget as Node | null;
    if (relatedTarget && event.currentTarget.contains(relatedTarget)) {
      return;
    }
    clearLeaveTimer();
    leaveTimerRef.current = window.setTimeout(() => {
      leaveTimerRef.current = null;
      setActive(false);
    }, 60);
  };

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!hasDraggedFiles(event.dataTransfer)) {
      return;
    }
    if (event.defaultPrevented) {
      reset();
      return;
    }
    event.preventDefault();
    reset();
    if (!enabled) {
      return;
    }
    const files = filesFromDataTransfer(event.dataTransfer);
    if (files.length > 0) {
      onFiles(files);
    }
  };

  return (
    <section
      className={cn("relative", className)}
      aria-label="File upload drop area"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {children}
      {active && (
        <div
          className="border-primary/40 pointer-events-none fixed inset-0 z-50 flex items-start justify-center border-4 border-dashed p-6"
          aria-hidden="true"
          data-testid="file-drop-overlay"
        >
          <div className="border-primary bg-background mt-16 flex w-full max-w-md flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center shadow-lg">
            <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
              <Upload className="size-6" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="font-medium">Drop files to upload</p>
              <p className="text-muted-foreground text-sm">{label}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
