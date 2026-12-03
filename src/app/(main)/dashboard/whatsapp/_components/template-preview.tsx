import { cn } from "cn";
import { MessageCircle } from "lucide-react";

import { renderTemplate, templatePlaceholders } from "@/lib/whatsapp/render-template";

import { sampleValue } from "./data";

interface TemplatePreviewProps {
  content: string;
  variables?: Record<string, string>;
  className?: string;
}

export function TemplatePreview({ content, variables, className }: TemplatePreviewProps) {
  const placeholders = templatePlaceholders(content);
  const values = variables ?? Object.fromEntries(placeholders.map((name) => [name, sampleValue(name)]));
  const rendered = renderTemplate(content, values);

  return (
    <div className={cn("flex h-full min-h-64 flex-col rounded-xl bg-[#efeae2] p-4 dark:bg-zinc-800", className)}>
      <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
        <MessageCircle className="size-3.5" />
        WhatsApp preview
      </div>
      {rendered.trim() ? (
        <div className="relative max-w-[85%] rounded-lg rounded-tl-none bg-[#d9fdd3] px-3 py-2 text-sm whitespace-pre-wrap text-zinc-900 shadow-sm dark:bg-[#005c4b] dark:text-zinc-50">
          {rendered}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-zinc-400/40 text-xs text-zinc-500 dark:text-zinc-400">
          Tulis isi template untuk melihat preview.
        </div>
      )}
      {placeholders.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
          {placeholders.map((name) => (
            <span
              key={name}
              className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 dark:bg-white/10 dark:text-zinc-300"
            >
              {`{{${name}}}`}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
