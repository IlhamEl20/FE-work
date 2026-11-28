"use client";

import { cn } from "cn";
import { CircleAlert, MessageCircle, Search, UsersRound } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import type { WhatsAppChat } from "@/lib/api/whatsapp";

import { formatChatTime, initials } from "./utils";

interface ChatListProps {
  chats: WhatsAppChat[];
  activeChatId: string | null;
  search: string;
  showUnreadOnly: boolean;
  isLoading: boolean;
  error: string | null;
  onSearchChange: (value: string) => void;
  onToggleUnread: () => void;
  onSelect: (chat: WhatsAppChat) => void;
}

function chatPreview(chat: WhatsAppChat): string {
  if (chat.last_message?.trim()) {
    return chat.last_message;
  }
  switch (chat.last_message_type) {
    case "image":
      return "Photo";
    case "video":
      return "Video";
    case "audio":
    case "voice":
      return "Voice message";
    case "document":
      return "Document";
    default:
      return "No messages yet";
  }
}

export function ChatList({
  chats,
  activeChatId,
  search,
  showUnreadOnly,
  isLoading,
  error,
  onSearchChange,
  onToggleUnread,
  onSelect,
}: ChatListProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-col gap-3 border-b p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <MessageCircle className="size-4 text-muted-foreground" />
            <h2 className="truncate text-sm font-semibold">Chats</h2>
          </div>
          <Button
            type="button"
            variant={showUnreadOnly ? "secondary" : "ghost"}
            size="xs"
            aria-pressed={showUnreadOnly}
            onClick={onToggleUnread}
          >
            Unread
          </Button>
        </div>
        <InputGroup className="h-8">
          <InputGroupAddon align="inline-start">
            <Search className="size-3.5" />
          </InputGroupAddon>
          <InputGroupInput
            className="h-8"
            placeholder="Search chats..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Search chats"
          />
        </InputGroup>
      </div>

      {error && (
        <div className="border-b p-3">
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>Chats unavailable</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading && chats.length === 0 ? (
          <div className="flex flex-col gap-1 p-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 rounded-lg p-2">
                <Skeleton className="size-10 rounded-full" />
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : chats.length === 0 ? (
          <Empty className="h-full border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageCircle />
              </EmptyMedia>
              <EmptyTitle>No chats found</EmptyTitle>
              <EmptyDescription>
                {search || showUnreadOnly
                  ? "Try a different search or filter."
                  : "New WhatsApp chats will appear here."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-0.5 p-2" aria-label="WhatsApp chats">
            {chats.map((chat) => {
              const active = chat.id === activeChatId;
              return (
                <li key={chat.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(chat)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active && "bg-muted",
                    )}
                    aria-current={active ? "true" : undefined}
                  >
                    <Avatar size="lg" className="size-10">
                      <AvatarFallback>
                        {chat.is_group ? <UsersRound className="size-4" /> : initials(chat.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium">{chat.name}</span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {formatChatTime(chat.timestamp)}
                        </span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-muted-foreground">{chatPreview(chat)}</span>
                        <span className="flex shrink-0 items-center gap-1">
                          {chat.muted && <span className="text-[10px] text-muted-foreground">Muted</span>}
                          {chat.unread_count > 0 && (
                            <Badge variant="default" className="h-5 min-w-5 justify-center px-1.5 text-[10px]">
                              {chat.unread_count > 99 ? "99+" : chat.unread_count}
                            </Badge>
                          )}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
