"use client";

import { Message, useChatStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import {
  Copy,
  Check,
  RefreshCw,
  Sparkles,
  Loader2,
} from "lucide-react";
import { useState, useRef, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { regenerateLastResponse } from "@/lib/chat-stream";

interface MessageBubbleProps {
  message: Message;
  chatId: string;
}

export function MessageBubble({ message, chatId }: MessageBubbleProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const isUser = message.role === "user";

  const fenceIndex = useRef(0);
  fenceIndex.current = 0;

  const copyToClipboard = async (text: string, codeId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(codeId);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const copyWholeMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const chats = useChatStore((s) => s.chats);
  const chat = chats.find((c) => c.id === chatId);
  const last = chat?.messages[chat.messages.length - 1];
  const isLastAssistant =
    !isUser && last?.id === message.id && message.role === "assistant";
  const canRegenerate =
    isLastAssistant && !message.isStreaming && message.content.length > 0;

  return (
    <div
      className={cn(
        "group flex w-full gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <div
          className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted/50 text-primary shadow-sm"
          aria-hidden
        >
          <Sparkles className="h-4 w-4" />
        </div>
      )}

      <div
        className={cn(
          "relative max-w-[min(90%,44rem)] rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4",
          "shadow-sm ring-1 transition-shadow",
          isUser
            ? "bg-primary text-primary-foreground ring-primary/20"
            : "border border-border/80 bg-card/95 text-card-foreground ring-border/40 backdrop-blur-sm"
        )}
      >
        {message.attachmentNames && message.attachmentNames.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {message.attachmentNames.map((name) => (
              <span
                key={name}
                className={cn(
                  "rounded-lg px-2 py-0.5 text-[11px] font-medium",
                  isUser
                    ? "bg-primary-foreground/15 text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {name}
              </span>
            ))}
          </div>
        )}

        {message.images && message.images.length > 0 && (
          <div className="mb-3 space-y-2">
            {message.images.map((imageUrl, index) => (
              <div
                key={`${message.id}-img-${index}`}
                className="overflow-hidden rounded-xl border border-border/80"
              >
                <img
                  src={imageUrl}
                  className="max-h-72 w-full object-contain bg-muted/30"
                  alt="Attachment"
                />
              </div>
            ))}
          </div>
        )}

        {message.isStreaming && !message.content && (
          <div className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>Thinking…</span>
          </div>
        )}

        <div
          className={cn(
            "prose max-w-none text-[15px] leading-relaxed",
            isUser
              ? "prose-p:text-primary-foreground/95 prose-headings:text-primary-foreground prose-strong:text-primary-foreground prose-code:text-primary-foreground"
              : "dark:prose-invert prose-p:text-foreground/95 prose-headings:text-foreground prose-strong:text-foreground"
          )}
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
            components={{
              code({ className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || "");
                const isInline = !match;
                const idx = fenceIndex.current++;
                const codeId = `${message.id}-code-${idx}`;

                return !isInline && match ? (
                  <div className="relative my-4 first:mt-0">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="absolute right-2 top-2 z-10 h-8 gap-1.5 rounded-lg border border-border/60 bg-background/90 px-2 text-xs shadow-sm backdrop-blur-sm"
                      onClick={() =>
                        copyToClipboard(String(children).replace(/\n$/, ""), codeId)
                      }
                    >
                      {copiedCode === codeId ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      Copy
                    </Button>
                    <SyntaxHighlighter
                      style={oneDark as { [key: string]: CSSProperties }}
                      language={match[1]}
                      PreTag="div"
                      className="rounded-xl !m-0 !bg-[#0d1117] text-[13px] !p-4 pt-12 ring-1 ring-border/40"
                    >
                      {String(children).replace(/\n$/, "")}
                    </SyntaxHighlighter>
                  </div>
                ) : (
                  <code
                    className={cn(
                      "rounded-md px-1.5 py-0.5 font-mono text-[0.9em]",
                      isUser
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "bg-muted text-foreground"
                    )}
                    {...props}
                  >
                    {children}
                  </code>
                );
              },
            }}
          >
            {message.content || (message.isStreaming ? " " : "")}
          </ReactMarkdown>
        </div>

        <div
          className={cn(
            "mt-3 flex flex-wrap items-center gap-2 border-t pt-2.5",
            isUser ? "border-primary-foreground/15" : "border-border/60"
          )}
        >
          <span
            className={cn(
              "text-[10px] tabular-nums opacity-70",
              isUser ? "text-primary-foreground/80" : "text-muted-foreground"
            )}
          >
            {new Date(message.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {!isUser && message.model && (
            <span className="text-[10px] text-muted-foreground opacity-80">
              · {message.model}
            </span>
          )}
          {message.stopped && (
            <span className="text-[10px] text-amber-600 dark:text-amber-400">
              · Stopped
            </span>
          )}

          <div className="ml-auto flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100">
            {!isUser && message.content.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 rounded-lg px-2 text-[11px] text-muted-foreground hover:text-foreground"
                onClick={() => void copyWholeMessage()}
              >
                {copiedAll ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span className="ml-1 hidden sm:inline">Copy</span>
              </Button>
            )}
            {canRegenerate && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 rounded-lg px-2 text-[11px] text-muted-foreground hover:text-foreground"
                onClick={() => regenerateLastResponse(chatId)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="ml-1 hidden sm:inline">Regenerate</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
