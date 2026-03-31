"use client";

import { useEffect, useState } from "react";
import { useChatStore } from "@/lib/store";
import { MessageSquare } from "lucide-react";
import { ChatMessages } from "@/components/ChatMessages";
import { ChatInput } from "@/components/ChatInput";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function ChatPage() {
  const { currentChatId, chats, loadChats, createChat, selectChat } = useChatStore();
  const [isLoading, setIsLoading] = useState(true);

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

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col min-h-0 bg-background">
      {/* Chat column header — keeps context without eating scroll area */}
      <header className="flex-shrink-0 z-10 flex items-center justify-between gap-3 border-b border-border/80 bg-background/90 px-4 py-3 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-foreground">
            {currentChat?.title ?? "Chat"}
          </h2>
          <p className="text-[11px] text-muted-foreground truncate">
            {currentChat
              ? `${currentChat.messages.length} messages`
              : "Select or start a conversation"}
          </p>
        </div>
        <Button variant="outline" size="sm" className="rounded-lg shrink-0" asChild>
          <Link href="/settings">API & settings</Link>
        </Button>
      </header>

      {/* Scrollable transcript */}
      <div className="flex-1 min-h-0 flex flex-col relative">
        {currentChat ? (
          <ChatMessages messages={currentChat.messages} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-primary">
              <MessageSquare className="h-8 w-8" />
            </div>
            <div className="space-y-2 max-w-sm">
              <p className="text-lg font-semibold tracking-tight">No chat selected</p>
              <p className="text-sm text-muted-foreground leading-relaxed">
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

      {/* Pinned composer — does not scroll with messages */}
      <div className="flex-shrink-0 border-t border-border/80 bg-gradient-to-t from-background via-background to-background/95 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_-16px_rgba(0,0,0,0.45)]">
        <div className="mx-auto w-full max-w-3xl">
          <ChatInput disabled={!currentChat} showHint />
        </div>
      </div>
    </div>
  );
}
