"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useChatStore, useModelStore, useSettingsStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { ModelSelector } from "@/components/ModelSelector";
import {
  Plus,
  MessageSquare,
  Trash2,
  Settings,
  PanelLeftClose,
  Mic,
  MicOff,
  Zap,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SidebarProps = {
  onRequestCollapse: () => void;
};

export function Sidebar({ onRequestCollapse }: SidebarProps) {
  const { chats, currentChatId, createChat, selectChat, deleteChat } =
    useChatStore();
  const { isMultiAgentMode, toggleMultiAgentMode } = useModelStore();
  const { voiceEnabled, toggleVoice } = useSettingsStore();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [chats, query]);

  return (
    <div className="flex h-full flex-col border-border bg-card text-card-foreground">
      <div className="space-y-3 border-b border-border p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Grok
            </p>
            <h1 className="truncate text-lg font-semibold tracking-tight">
              Alpha
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              Local-first AI chat
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
            onClick={onRequestCollapse}
            aria-label="Hide sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </Button>
        </div>

        <Button
          onClick={() => void createChat()}
          className="h-10 w-full justify-center gap-2 rounded-xl font-medium shadow-sm"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          New chat
        </Button>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats…"
            className="h-9 rounded-xl border-border/80 bg-background/80 pl-8 text-sm"
            aria-label="Search conversations"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2 custom-scrollbar">
        <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Conversations
        </p>
        <div className="space-y-0.5">
          {chats.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm leading-relaxed text-muted-foreground">
              No chats yet. Create one to start.
            </p>
          ) : filtered.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              No matches for “{query.trim()}”.
            </p>
          ) : (
            filtered.map((chat) => (
              <div
                key={chat.id}
                role="button"
                tabIndex={0}
                onClick={() => selectChat(chat.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectChat(chat.id);
                  }
                }}
                className={cn(
                  "group flex cursor-pointer items-center gap-2 rounded-xl px-2 py-2 transition-colors",
                  currentChatId === chat.id
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted/80"
                )}
              >
                <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate text-sm font-medium">{chat.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {chat.messages.length} messages
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    void deleteChat(chat.id);
                  }}
                  aria-label="Delete chat"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="space-y-3 border-t border-border bg-muted/15 p-3">
        <div className="space-y-1.5">
          <p className="px-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Model
          </p>
          <ModelSelector className="w-full" />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={isMultiAgentMode ? "default" : "outline"}
            size="sm"
            className="h-8 min-w-[6.5rem] flex-1 gap-1.5 rounded-lg text-xs"
            onClick={() => toggleMultiAgentMode()}
            title="Uses multi-agent Grok model when supported"
          >
            <Zap className="h-3.5 w-3.5" />
            Multi-agent
          </Button>
          <Button
            variant={voiceEnabled ? "default" : "outline"}
            size="sm"
            className="h-8 rounded-lg px-2"
            onClick={() => toggleVoice()}
            aria-label="Voice preference"
            title="Voice features coming soon"
          >
            {voiceEnabled ? (
              <Mic className="h-3.5 w-3.5" />
            ) : (
              <MicOff className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>

        <Separator className="bg-border/80" />

        <Button
          variant="outline"
          size="sm"
          className="h-9 w-full justify-start gap-2 rounded-xl"
          asChild
        >
          <Link href="/settings">
            <Settings className="h-4 w-4 opacity-80" />
            Settings & API key
          </Link>
        </Button>

        <p className="px-0.5 text-[10px] leading-snug text-muted-foreground">
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[9px]">
            ⌘B
          </kbd>{" "}
          or{" "}
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[9px]">
            Ctrl+B
          </kbd>{" "}
          toggles this sidebar.
        </p>
      </div>
    </div>
  );
}
