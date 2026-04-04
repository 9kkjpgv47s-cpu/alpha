"use client";

import { useEffect, useState, useRef } from "react";
import { useChatStore } from "@/lib/store";
import { MessageSquare, Pencil, Check, X } from "lucide-react";
import { ChatMessages } from "@/components/ChatMessages";
import { ChatInput } from "@/components/ChatInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";

export default function ChatPage() {
  const { currentChatId, chats, loadChats, createChat, selectChat, updateChatTitle } =
    useChatStore();
  const [isLoading, setIsLoading] = useState(true);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadChats();
      if (cancelled) return;
      const s = useChatStore.getState();
      if (s.chats.length === 0) {
        await s.createChat();
      } else if (!s.currentChatId) {
        s.selectChat(s.chats[0].id);
      }
    })().finally(() => {
      if (!cancelled) setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [loadChats]);

  const currentChat = chats.find((c) => c.id === currentChatId);

  useEffect(() => {
    if (editingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [editingTitle]);

  useEffect(() => {
    if (currentChat) setTitleDraft(currentChat.title);
  }, [currentChat?.id, currentChat?.title]);

  const startRename = () => {
    if (!currentChat) return;
    setTitleDraft(currentChat.title);
    setEditingTitle(true);
  };

  const saveTitle = () => {
    if (!currentChatId) return;
    const t = titleDraft.trim();
    if (t) void updateChatTitle(currentChatId, t);
    setEditingTitle(false);
  };

  const cancelRename = () => {
    if (currentChat) setTitleDraft(currentChat.title);
    setEditingTitle(false);
  };

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      <header className="z-10 flex shrink-0 items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-4 py-3 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <div className="min-w-0 flex-1">
          {editingTitle && currentChat ? (
            <div className="flex items-center gap-2">
              <Input
                ref={titleInputRef}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveTitle();
                  if (e.key === "Escape") cancelRename();
                }}
                className="h-9 max-w-md rounded-lg text-sm font-semibold"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 shrink-0 rounded-lg"
                onClick={() => saveTitle()}
                aria-label="Save title"
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 shrink-0 rounded-lg"
                onClick={() => cancelRename()}
                aria-label="Cancel"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <h2 className="truncate text-sm font-semibold text-foreground">
                {currentChat?.title ?? "Chat"}
              </h2>
              {currentChat && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
                  onClick={startRename}
                  aria-label="Rename conversation"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          )}
          <p className="truncate text-[11px] text-muted-foreground">
            {currentChat
              ? `${currentChat.messages.length} messages`
              : "Select or start a conversation"}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 rounded-lg"
          asChild
        >
          <Link href="/settings">Settings</Link>
        </Button>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        {currentChat ? (
          <ChatMessages messages={currentChat.messages} chatId={currentChat.id} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
              <MessageSquare className="h-8 w-8" />
            </div>
            <div className="max-w-sm space-y-2">
              <p className="text-lg font-semibold tracking-tight">
                No chat selected
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Pick a conversation in the sidebar or start a fresh one.
              </p>
            </div>
            <Button
              onClick={() => void createChat()}
              className="rounded-xl"
            >
              New chat
            </Button>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border/80 bg-gradient-to-t from-background via-background to-transparent px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_-20px_rgba(0,0,0,0.35)]">
        <div className="mx-auto w-full max-w-3xl">
          <ChatInput disabled={!currentChat} showHint />
        </div>
      </div>
    </div>
  );
}
