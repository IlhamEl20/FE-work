"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { cn } from "cn";
import { MessageCircle, QrCode, RefreshCw } from "lucide-react";

import { useAuth } from "@/components/auth/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/client";
import {
  createWhatsAppEventsTicket,
  getWhatsAppQR,
  getWhatsAppSession,
  listWhatsAppChats,
  listWhatsAppMessages,
  markWhatsAppChatRead,
  sendWhatsAppText,
  type WhatsAppChat,
  type WhatsAppInboxEvent,
  type WhatsAppMessage,
  type WhatsAppMessagePage,
  type WhatsAppQR,
  type WhatsAppSession,
  whatsAppAbsoluteUrl,
} from "@/lib/api/whatsapp";

import { ChatList } from "./chat-list";
import { ChatThread } from "./chat-thread";
import { QrDialog } from "./qr-dialog";
import { SessionBanner } from "./session-banner";
import { mergeMessages } from "./utils";

type EventConnection = "connecting" | "live" | "polling";
type MessageLoadMode = "replace" | "poll" | "older";

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function idempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function WhatsAppInbox() {
  const { hasPermission } = useAuth();
  const canSend = hasPermission("whatsapp.send");
  const canManage = hasPermission("whatsapp.manage");

  const [session, setSession] = useState<WhatsAppSession | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [chats, setChats] = useState<WhatsAppChat[]>([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [chatsError, setChatsError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<WhatsAppMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [pageInfo, setPageInfo] = useState<{ nextCursor?: string; hasMore: boolean }>({ hasMore: false });
  const [olderLoading, setOlderLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [eventState, setEventState] = useState<EventConnection>("connecting");
  const [qrOpen, setQrOpen] = useState(false);
  const [qr, setQr] = useState<WhatsAppQR | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const activeChatRef = useRef<string | null>(null);
  const messagesRequestRef = useRef(0);
  const eventHandlerRef = useRef<(event: WhatsAppInboxEvent) => void>(() => undefined);
  const chatRefreshTimerRef = useRef<number | null>(null);
  const readTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    activeChatRef.current = activeChatId;
  }, [activeChatId]);

  const loadSession = useCallback(async (silent = false) => {
    if (!silent) {
      setSessionLoading(true);
    }
    try {
      const next = await getWhatsAppSession();
      setSession(next);
      setSessionError(null);
    } catch (cause) {
      setSessionError(errorMessage(cause, "Unable to load the WhatsApp session."));
    } finally {
      if (!silent) {
        setSessionLoading(false);
      }
    }
  }, []);

  const loadChats = useCallback(async (silent = false) => {
    if (!silent) {
      setChatsLoading(true);
    }
    try {
      const next = await listWhatsAppChats();
      setChats(next);
      setChatsError(null);
    } catch (cause) {
      setChatsError(errorMessage(cause, "Unable to load WhatsApp chats."));
    } finally {
      if (!silent) {
        setChatsLoading(false);
      }
    }
  }, []);

  const markRead = useCallback(
    async (chatId: string) => {
      if (!canSend) {
        return;
      }
      try {
        await markWhatsAppChatRead(chatId);
        setChats((current) => current.map((chat) => (chat.id === chatId ? { ...chat, unread_count: 0 } : chat)));
      } catch {
        // Read receipts are best-effort; polling will reconcile the unread count.
      }
    },
    [canSend],
  );

  const markActiveRead = useCallback(
    (chatId: string) => {
      const now = Date.now();
      const previous = readTimersRef.current[chatId] ?? 0;
      if (now - previous < 2_000) {
        return;
      }
      readTimersRef.current[chatId] = now;
      void markRead(chatId);
    },
    [markRead],
  );

  const scheduleChatsRefresh = useCallback(() => {
    if (chatRefreshTimerRef.current !== null) {
      return;
    }
    chatRefreshTimerRef.current = window.setTimeout(() => {
      chatRefreshTimerRef.current = null;
      void loadChats(true);
    }, 500);
  }, [loadChats]);

  const loadMessages = useCallback(async (chatId: string, mode: MessageLoadMode, cursor?: string) => {
    if (mode === "replace") {
      messagesRequestRef.current += 1;
    }
    const requestId = messagesRequestRef.current;
    if (mode === "replace") {
      setMessagesLoading(true);
      setMessages([]);
      setMessagesError(null);
    }
    if (mode === "older") {
      setOlderLoading(true);
    }
    try {
      const result: WhatsAppMessagePage = await listWhatsAppMessages(chatId, {
        limit: 50,
        cursor,
      });
      if (requestId !== messagesRequestRef.current || activeChatRef.current !== chatId) {
        return;
      }
      if (mode === "replace") {
        setMessages(mergeMessages([], result.messages));
        setPageInfo({ nextCursor: result.next_cursor, hasMore: result.has_more });
      } else if (mode === "older") {
        setMessages((current) => mergeMessages(result.messages, current));
        setPageInfo({ nextCursor: result.next_cursor, hasMore: result.has_more });
      } else {
        setMessages((current) => mergeMessages(current, result.messages));
      }
      setMessagesError(null);
    } catch (cause) {
      if (requestId !== messagesRequestRef.current) {
        return;
      }
      setMessagesError(errorMessage(cause, "Unable to load messages."));
    } finally {
      if (requestId === messagesRequestRef.current) {
        if (mode === "replace") {
          setMessagesLoading(false);
        }
        if (mode === "older") {
          setOlderLoading(false);
        }
      }
    }
  }, []);

  const handleSelectChat = (chat: WhatsAppChat) => {
    setActiveChatId(chat.id);
    activeChatRef.current = chat.id;
    setDraft("");
    setSendError(null);
    void loadMessages(chat.id, "replace");
    if (chat.unread_count > 0) {
      void markRead(chat.id);
    }
    if (window.matchMedia("(max-width: 767px)").matches) {
      window.scrollTo({ top: 0 });
    }
  };

  const handleBack = () => {
    setActiveChatId(null);
    activeChatRef.current = null;
    setMessages([]);
    setMessagesError(null);
    setPageInfo({ hasMore: false });
  };

  const handleSend = async () => {
    const chat = chats.find((item) => item.id === activeChatId);
    const text = draft.trim();
    if (!chat || !text || sending || !canSend || session?.status !== "ready") {
      return;
    }
    const tempId = `temp-${idempotencyKey()}`;
    const timestamp = Math.floor(Date.now() / 1000);
    const optimistic: WhatsAppMessage = {
      id: tempId,
      chat_id: chat.id,
      sender_name: "You",
      body: text,
      type: "text",
      direction: "outgoing",
      status: "pending",
      timestamp,
    };
    setMessages((current) => mergeMessages(current, [optimistic]));
    setDraft("");
    setSending(true);
    setSendError(null);
    setChats((current) =>
      current.map((item) =>
        item.id === chat.id
          ? { ...item, last_message: text, last_message_type: "text", timestamp, unread_count: 0 }
          : item,
      ),
    );

    try {
      const result = await sendWhatsAppText(chat.id, text, idempotencyKey());
      const sent: WhatsAppMessage = {
        ...optimistic,
        id: result.message_id ?? tempId,
        wa_message_id: result.message_id,
        status: "sent",
        timestamp: result.timestamp,
      };
      setMessages((current) => {
        const withoutTemp = current.filter((message) => message.id !== tempId);
        return mergeMessages(withoutTemp, [sent]);
      });
    } catch (cause) {
      setMessages((current) =>
        current.map((message) => (message.id === tempId ? { ...message, status: "failed" } : message)),
      );
      setDraft((current) => (current ? current : text));
      setSendError(
        cause instanceof ApiError && cause.code === "TIMEOUT"
          ? "Message status unknown. Check the chat before sending again."
          : errorMessage(cause, "Unable to send the message."),
      );
    } finally {
      setSending(false);
    }
  };

  const refreshQR = useCallback(async (silent = false) => {
    if (!silent) {
      setQrLoading(true);
    }
    try {
      const next = await getWhatsAppQR();
      setQr(next);
      setQrError(null);
    } catch (cause) {
      setQrError(errorMessage(cause, "QR code is not available."));
    } finally {
      if (!silent) {
        setQrLoading(false);
      }
    }
  }, []);

  const handleShowQR = () => {
    setQrOpen(true);
    void refreshQR();
  };

  const activeChat = chats.find((chat) => chat.id === activeChatId) ?? null;
  const filteredChats = useMemo(() => {
    const term = search.trim().toLowerCase();
    return chats
      .filter((chat) => {
        const matchesSearch =
          !term ||
          chat.name.toLowerCase().includes(term) ||
          chat.phone?.toLowerCase().includes(term) ||
          chat.last_message?.toLowerCase().includes(term);
        return matchesSearch && (!showUnreadOnly || chat.unread_count > 0);
      })
      .sort((left, right) => {
        if (left.pinned !== right.pinned) {
          return left.pinned ? -1 : 1;
        }
        return right.timestamp - left.timestamp;
      });
  }, [chats, search, showUnreadOnly]);

  useEffect(() => {
    void loadSession();
    void loadChats();
  }, [loadChats, loadSession]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadSession(true);
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [loadSession]);

  useEffect(() => {
    if (!qrOpen) {
      return;
    }
    const timer = window.setInterval(() => void refreshQR(true), 20_000);
    return () => window.clearInterval(timer);
  }, [qrOpen, refreshQR]);

  const handleInboxEvent = (event: WhatsAppInboxEvent) => {
    if (event.message) {
      const message = event.message;
      setChats((current) => {
        const exists = current.some((chat) => chat.id === message.chat_id);
        if (!exists) {
          scheduleChatsRefresh();
          return current;
        }
        return current.map((chat) => {
          if (chat.id !== message.chat_id) {
            return chat;
          }
          const isActive = activeChatRef.current === chat.id;
          const unread = isActive ? 0 : message.direction === "incoming" ? chat.unread_count + 1 : chat.unread_count;
          return {
            ...chat,
            last_message: message.body ?? chat.last_message,
            last_message_type: message.type,
            timestamp: message.timestamp,
            unread_count: unread,
          };
        });
      });
      if (activeChatRef.current === message.chat_id) {
        setMessages((current) => mergeMessages(current, [message]));
        if (message.direction === "incoming") {
          markActiveRead(message.chat_id);
        }
      }
      return;
    }

    if (event.type === "message.ack" || event.type === "message.failed") {
      setMessages((current) =>
        current.map((message) =>
          message.wa_message_id === event.message_id || message.id === event.message_id
            ? { ...message, status: event.status }
            : message,
        ),
      );
      return;
    }

    if (event.type === "message.revoked" || event.type === "message.edited") {
      if (activeChatRef.current && (!event.chat_id || event.chat_id === activeChatRef.current)) {
        void loadMessages(activeChatRef.current, "poll");
      }
      scheduleChatsRefresh();
      return;
    }

    if (event.type === "session.qr") {
      if (event.qr_code) {
        setQr({ qr_code: event.qr_code, status: "qr_ready" });
      }
      setSession((current) =>
        current ? { ...current, status: "qr_ready" } : { status: "qr_ready", engine_loaded: true },
      );
      return;
    }

    if (event.type.startsWith("session.")) {
      if (event.session) {
        setSession((current) => ({
          status: event.session?.status ?? current?.status ?? "unknown",
          phone: event.session?.phone ?? current?.phone,
          push_name: event.session?.push_name ?? current?.push_name,
          connected_at: event.session?.connected_at ?? current?.connected_at,
          last_active: event.session?.last_active ?? current?.last_active,
          engine_loaded: event.session?.engine_loaded ?? current?.engine_loaded ?? true,
          restriction: event.session?.restriction ?? current?.restriction,
        }));
      }
      if (event.session?.status === "ready") {
        setQrOpen(false);
        setQr(null);
        void loadSession(true);
        void loadChats(true);
      }
    }
  };
  eventHandlerRef.current = handleInboxEvent;

  useEffect(() => {
    let cancelled = false;
    let source: EventSource | null = null;
    let retryTimer: number | undefined;
    let attempt = 0;

    const scheduleRetry = () => {
      if (cancelled) {
        return;
      }
      const delay = Math.min(30_000, 1_000 * 2 ** Math.min(attempt, 5));
      attempt += 1;
      retryTimer = window.setTimeout(() => void connect(), delay);
    };

    const connect = async () => {
      if (cancelled) {
        return;
      }
      setEventState("connecting");
      try {
        const ticket = await createWhatsAppEventsTicket();
        if (cancelled) {
          return;
        }
        source = new EventSource(whatsAppAbsoluteUrl(ticket.url));
        source.onopen = () => {
          attempt = 0;
          setEventState("live");
        };
        source.onmessage = (message) => {
          try {
            eventHandlerRef.current(JSON.parse(message.data) as WhatsAppInboxEvent);
          } catch {
            // Ignore malformed events; polling remains the source of truth.
          }
        };
        source.onerror = () => {
          source?.close();
          source = null;
          if (cancelled) {
            return;
          }
          setEventState("polling");
          scheduleRetry();
        };
      } catch {
        if (cancelled) {
          return;
        }
        setEventState("polling");
        scheduleRetry();
      }
    };

    void connect();
    return () => {
      cancelled = true;
      source?.close();
      if (retryTimer !== undefined) {
        window.clearTimeout(retryTimer);
      }
    };
  }, []);

  useEffect(() => {
    const interval = window.setInterval(
      () => {
        if (document.visibilityState !== "visible") {
          return;
        }
        void loadChats(true);
        if (activeChatRef.current) {
          void loadMessages(activeChatRef.current, "poll");
        }
      },
      eventState === "live" ? 30_000 : 5_000,
    );
    return () => window.clearInterval(interval);
  }, [eventState, loadChats, loadMessages]);

  useEffect(() => {
    return () => {
      if (chatRefreshTimerRef.current !== null) {
        window.clearTimeout(chatRefreshTimerRef.current);
      }
    };
  }, []);

  const handleRefresh = () => {
    void loadSession();
    void loadChats();
    if (activeChatRef.current) {
      void loadMessages(activeChatRef.current, "replace");
    }
  };

  return (
    <div
      data-content-padding="false"
      className="flex h-[calc(100dvh-3rem)] min-h-0 flex-col overflow-hidden bg-background"
    >
      <header className="flex h-14 shrink-0 flex-wrap items-center gap-3 border-b px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <MessageCircle className="size-4 text-muted-foreground" />
          <h1 className="text-sm font-semibold">WhatsApp</h1>
          <Badge
            variant={eventState === "live" ? "default" : eventState === "connecting" ? "secondary" : "outline"}
            className="h-5 px-1.5 text-[10px]"
          >
            {eventState === "live" ? "Live" : eventState === "connecting" ? "Connecting" : "Polling"}
          </Badge>
        </div>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          <span className="hidden max-w-40 truncate text-xs text-muted-foreground sm:block">
            {session?.status === "ready"
              ? (session.phone ?? session.push_name ?? "Connected")
              : (session?.status ?? sessionError ?? "Checking...")}
          </span>
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              session?.status === "ready" ? "bg-emerald-500" : "bg-destructive",
            )}
            role="status"
            aria-label={session?.status === "ready" ? "Connected" : "Disconnected"}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleRefresh}
            aria-label="Refresh WhatsApp inbox"
          >
            <RefreshCw />
          </Button>
          {canManage && (
            <Button type="button" variant="outline" size="sm" onClick={handleShowQR}>
              <QrCode data-icon="inline-start" />
              QR
            </Button>
          )}
        </div>
      </header>

      <SessionBanner session={session} isLoading={sessionLoading} canManage={canManage} onShowQR={handleShowQR} />

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className={cn("min-h-0 border-r bg-background md:flex", activeChatId ? "hidden md:flex" : "flex")}>
          <ChatList
            chats={filteredChats}
            activeChatId={activeChatId}
            search={search}
            showUnreadOnly={showUnreadOnly}
            isLoading={chatsLoading}
            error={chatsError}
            onSearchChange={setSearch}
            onToggleUnread={() => setShowUnreadOnly((current) => !current)}
            onSelect={handleSelectChat}
          />
        </aside>
        <main className={cn("min-h-0 flex-col bg-background md:flex", activeChatId ? "flex" : "hidden md:flex")}>
          {chatsLoading && !activeChat && !session ? (
            <div className="flex h-full items-center justify-center">
              <Spinner className="size-6 text-muted-foreground" />
            </div>
          ) : (
            <ChatThread
              chat={activeChat}
              messages={messages}
              isLoading={messagesLoading}
              error={messagesError}
              hasMore={pageInfo.hasMore}
              olderLoading={olderLoading}
              canSend={canSend}
              sessionReady={session?.status === "ready"}
              sending={sending}
              sendError={sendError}
              draft={draft}
              onDraftChange={setDraft}
              onSend={() => void handleSend()}
              onLoadOlder={() => {
                if (activeChat && pageInfo.nextCursor) {
                  void loadMessages(activeChat.id, "older", pageInfo.nextCursor);
                }
              }}
              onBack={handleBack}
            />
          )}
        </main>
      </div>

      <QrDialog
        open={qrOpen}
        qr={qr}
        isLoading={qrLoading}
        error={qrError}
        onOpenChange={setQrOpen}
        onRefresh={() => void refreshQR()}
      />
    </div>
  );
}
