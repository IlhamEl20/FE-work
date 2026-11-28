"use client";

import type { KeyboardEvent } from "react";

import { cn } from "cn";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

const MAX_TEXT_LENGTH = 4096;

interface MessageComposerProps {
  value: string;
  disabled: boolean;
  sending: boolean;
  error: string | null;
  onChange: (value: string) => void;
  onSend: () => void;
}

export function MessageComposer({ value, disabled, sending, error, onChange, onSend }: MessageComposerProps) {
  const canSend = !disabled && !sending && value.trim().length > 0;
  const remaining = MAX_TEXT_LENGTH - [...value].length;

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  return (
    <div className="border-t bg-background p-3">
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) {
            onSend();
          }
        }}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={disabled ? "WhatsApp is not connected" : "Type a message..."}
            disabled={disabled}
            maxLength={MAX_TEXT_LENGTH}
            rows={1}
            aria-label="Message"
            className={cn("max-h-36 min-h-9 resize-none py-2", error && "border-destructive")}
          />
          <div className="flex items-center justify-between gap-2 px-1">
            <span className={cn("text-[10px] text-muted-foreground", remaining < 200 && "text-destructive")}>
              {remaining < 200 ? `${remaining} characters left` : "Enter to send · Shift+Enter for a new line"}
            </span>
            {error && <span className="truncate text-[10px] text-destructive">{error}</span>}
          </div>
        </div>
        <Button type="submit" size="icon" disabled={!canSend} aria-label="Send message">
          {sending ? <Spinner className="size-4" /> : <Send className="size-4" />}
        </Button>
      </form>
    </div>
  );
}
