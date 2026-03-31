"use client";

import Link from "next/link";
import { useChatStore, useModelStore, useSettingsStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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
  MessageCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SidebarProps = {
  onRequestCollapse: () => void;
};

export function Sidebar({ onRequestCollapse }: SidebarProps) {
  const { chats, currentChatId, createChat, selectChat, deleteChat } = useChatStore();
  const { isMultiAgentMode, toggleMultiAgentMode } = useModelStore();
  const { voiceEnabled, toggleVoice } = useSettingsStore();

  return (
    <div className="flex flex-col h-full bg-card text-card-foreground border-border">
      <div className="p-3 border-b border-border space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Grok
            </p>
            <h1 className="text-lg font-semibold tracking-tight truncate">Alpha</h1>
            <p className="text-[11px] text-muted-foreground truncate">
              xAI-powered chat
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
          className="w-full justify-center gap-2 rounded-xl h-10 font-medium shadow-sm"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          New chat
        </Button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-2 py-2">
        <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Conversations
        </p>
        <div className="space-y-0.5">
          {chats.length === 0 ? (
            <p className="px-2 py-6 text-sm text-muted-foreground text-center leading-relaxed">
              No chats yet. Create one to start.
            </p>
          ) : (
            chats.map((chat) => (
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
                  "group flex items-center gap-2 rounded-xl px-2 py-2 cursor-pointer transition-colors",
                  currentChatId === chat.id
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted/80"
                )}
              >
                <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-medium truncate">{chat.title}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {chat.messages.length} messages
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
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

      <div className="p-3 border-t border-border space-y-3 bg-muted/20">
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground px-1">
            Model
          </p>
          <ModelSelector className="w-full" />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={isMultiAgentMode ? "default" : "outline"}
            size="sm"
            className="rounded-lg h-8 gap-1.5 text-xs flex-1 min-w-[6.5rem]"
            onClick={() => toggleMultiAgentMode()}
            title="Experimental — API support varies"
          >
            <Zap className="h-3.5 w-3.5" />
            Multi-agent
          </Button>
          <Button
            variant={voiceEnabled ? "default" : "outline"}
            size="sm"
            className="rounded-lg h-8 px-2"
            onClick={() => toggleVoice()}
            aria-label="Toggle voice"
            title="Voice (UI only)"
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
          className="w-full justify-start gap-2 rounded-xl h-9"
          asChild
        >
          <Link href="/settings">
            <Settings className="h-4 w-4 opacity-80" />
            Settings & API key
          </Link>
        </Button>

        <p className="text-[10px] text-muted-foreground leading-snug px-0.5 flex gap-1.5 items-start">
          <MessageCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-70" />
          <span>
            Composer stays fixed at the bottom while you scroll messages — like chat apps you know.
          </span>
        </p>
      </div>
    </div>
  );
}
