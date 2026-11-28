"use client";

import { useEffect, useRef } from "react";

import { cn } from "cn";
import { format, isToday, isYesterday } from "date-fns";
import { ArrowLeft, CircleAlert, MessageCircle, UsersRound } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { WhatsAppChat, WhatsAppMessage } from "@/lib/api/whatsapp";

import { MessageBubble } from "./message-bubble";
import { MessageComposer } from "./message-composer";
import { initials } from "./utils";

interface ChatThreadProps {
  chat: WhatsAppChat | null;
  messages: WhatsAppMessage[];
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  olderLoading: boolean;
  canSend: boolean;
  sessionReady: boolean;
  sending: boolean;
  sendError: string | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onLoadOlder: () => void;
  onBack: () => void;
}

function dateLabel(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  if (isToday(date)) {
    return "Today";
  }
  if (isYesterday(date)) {
    return "Yesterday";
  }
  return format(date, "EEEE, d MMMM yyyy");
}

export function ChatThread({
  chat,
  messages,
  isLoading,
  error,
  hasMore,
  olderLoading,
  canSend,
  sessionReady,
  sending,
  sendError,
  draft,
  onDraftChange,
  onSend,
  onLoadOlder,
  onBack,
}: ChatThreadProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);
  const previousChatRef = useRef<string | null>(null);

  useEffect(() => {
    if (chat?.id !== previousChatRef.current) {
      previousChatRef.current = chat?.id ?? null;
      atBottomRef.current = true;
      requestAnimationFrame(() => {
        const viewport = viewportRef.current;
        if (viewport) {
          viewport.scrollTop = viewport.scrollHeight;
        }
      });
    }
  }, [chat?.id]);

  useEffect(() => {
    void messages.length;
    if (atBottomRef.current === true) {
      requestAnimationFrame(() => {
        const viewport = viewportRef.current;
        if (viewport) {
          viewport.scrollTop = viewport.scrollHeight;
        }
      });
    }
  }, [messages.length]);

  if (!chat) {
    return (
      <div className="flex h-full min-h-0 items-center justify-center bg-muted/10 p-6">
        <Empty className="border-0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageCircle />
            </EmptyMedia>
            <EmptyTitle>Select a chat</EmptyTitle>
            <EmptyDescription>Choose a WhatsApp conversation to view messages and reply.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  let previousDate = "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b px-3">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="md:hidden"
          onClick={onBack}
          aria-label="Back to chats"
        >
          <ArrowLeft />
        </Button>
        <Avatar size="lg" className="size-9">
          <AvatarFallback>{chat.is_group ? <UsersRound className="size-4" /> : initials(chat.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold">{chat.name}</h2>
            {chat.is_group && (
              <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                Group
              </Badge>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {chat.is_group ? "Group conversation" : (chat.phone ?? chat.id)}
          </p>
        </div>
      </header>

      <div
        ref={viewportRef}
        className="min-h-0 flex-1 overflow-y-auto bg-muted/10 px-3 py-4"
        onScroll={(event) => {
          const element = event.currentTarget;
          atBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 80;
        }}
      >
        {hasMore && (
          <div className="mb-3 flex justify-center">
            <Button type="button" variant="outline" size="sm" onClick={onLoadOlder} disabled={olderLoading}>
              {olderLoading ? <Spinner data-icon="inline-start" /> : null}
              Load older messages
            </Button>
          </div>
        )}

        {error && (
          <div className="mb-3">
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Messages unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}

        {isLoading && messages.length === 0 ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className={cn("flex", index % 2 === 0 ? "justify-start" : "justify-end")}>
                <Skeleton className="h-14 w-48 rounded-2xl" />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <Empty className="h-full border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageCircle />
              </EmptyMedia>
              <EmptyTitle>No messages yet</EmptyTitle>
              <EmptyDescription>Start the conversation from the composer below.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex flex-col gap-2">
            {messages.map((message) => {
              const label = message.timestamp ? dateLabel(message.timestamp) : "";
              const showLabel = label !== previousDate;
              previousDate = label;
              return (
                <div key={`${message.chat_id}-${message.id}`} className="flex flex-col gap-2">
                  {showLabel && label && (
                    <div className="flex justify-center py-1">
                      <span className="rounded-full bg-background px-2.5 py-1 text-[10px] font-medium text-muted-foreground ring-1 ring-border">
                        {label}
                      </span>
                    </div>
                  )}
                  <MessageBubble message={message} chatKind={chat.kind} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <MessageComposer
        value={draft}
        onChange={onDraftChange}
        onSend={onSend}
        disabled={!canSend || !sessionReady}
        sending={sending}
        error={sendError}
      />
    </div>
  );
}
