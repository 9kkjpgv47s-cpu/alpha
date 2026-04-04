"use client";

import {
  useState,
  useRef,
  FormEvent,
  useEffect,
  KeyboardEvent,
  useCallback,
} from "react";
import { newId, useChatStore, useModelStore, useSettingsStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Paperclip,
  Image as ImageIcon,
  Loader2,
  ArrowUp,
  Square,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  buildApiMessagesFromChat,
  isStreamActive,
  runAssistantStream,
  stopActiveChatStream,
} from "@/lib/chat-stream";

const MAX_TEXTAREA = 220;

type ChatInputProps = {
  disabled?: boolean;
  showHint?: boolean;
};

export function ChatInput({ disabled = false, showHint = false }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const currentChatId = useChatStore((s) => s.currentChatId);
  const addMessageWithId = useChatStore((s) => s.addMessageWithId);
  const { selectedModel } = useModelStore();
  const { apiKey } = useSettingsStore();

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA)}px`;
  }, [message]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && isStreamActive()) {
        e.preventDefault();
        stopActiveChatStream();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const streamReply = useCallback(
    async (chatId: string) => {
      if (!apiKey) return;

      const assistantId = newId();
      addMessageWithId({
        id: assistantId,
        role: "assistant",
        content: "",
        isStreaming: true,
        model: selectedModel,
      });

      const fresh = useChatStore.getState().chats.find((c) => c.id === chatId);
      if (!fresh) return;

      const messagesForAPI = buildApiMessagesFromChat(
        fresh.messages
          .filter((m) => m.id !== assistantId)
          .map((m) => ({
            role: m.role,
            content: m.content,
            images: m.images,
          }))
      );

      setBusy(true);
      try {
        await runAssistantStream({
          chatId,
          assistantMessageId: assistantId,
          messagesForAPI,
          model: selectedModel,
          apiKey,
        });
      } finally {
        setBusy(false);
      }
    },
    [addMessageWithId, apiKey, selectedModel]
  );

  const sendMessage = async () => {
    if (
      disabled ||
      (!message.trim() && attachments.length === 0 && images.length === 0)
    ) {
      return;
    }
    if (!currentChatId || !apiKey) return;

    const names = attachments.map((f) => f.name);
    const userId = newId();
    addMessageWithId({
      id: userId,
      role: "user",
      content: message,
      images: images.length > 0 ? images : undefined,
      attachmentNames: names.length > 0 ? names : undefined,
    });

    setMessage("");
    setAttachments([]);
    setImages([]);
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const cid = currentChatId;
    await streamReply(cid);
  };

  const handleStop = () => {
    stopActiveChatStream();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isStreamActive()) return;
    void sendMessage();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreamActive()) void sendMessage();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setAttachments((prev) => [...prev, ...files]);
    e.target.value = "";
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        setImages((prev) => [...prev, result]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const blocked = disabled || !currentChatId || !apiKey;
  const streaming = isStreamActive();
  const canSend =
    !blocked &&
    !busy &&
    !streaming &&
    (message.trim().length > 0 ||
      attachments.length > 0 ||
      images.length > 0);

  return (
    <div className="space-y-2">
      {showHint && (
        <p className="text-center text-[11px] text-muted-foreground">
          {!apiKey
            ? "Add your xAI API key in Settings to send messages."
            : "Enter to send · Shift+Enter for new line · Esc stops generation"}
        </p>
      )}

      {(attachments.length > 0 || images.length > 0) && (
        <div className="flex flex-wrap gap-1.5 px-1">
          {attachments.map((file, index) => (
            <span
              key={`f-${file.name}-${index}`}
              className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              {file.name}
            </span>
          ))}
          {images.map((src, index) => (
            <span
              key={`i-${src.slice(0, 24)}-${index}`}
              className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              <span
                className="h-5 w-5 rounded bg-cover bg-center ring-1 ring-border"
                style={{ backgroundImage: `url(${src})` }}
                aria-hidden
              />
              Image {index + 1}
            </span>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={cn(
          "relative flex items-end gap-2 rounded-2xl border border-border/90 bg-muted/35 p-2 pl-3 shadow-sm backdrop-blur-sm transition-[box-shadow,border-color]",
          "focus-within:border-primary/35 focus-within:shadow-[0_0_0_3px_hsl(var(--primary)/0.12)]",
          blocked && "opacity-60 pointer-events-none"
        )}
      >
        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={
            blocked && !apiKey
              ? "Configure API key in Settings…"
              : "Message Grok…"
          }
          disabled={Boolean(blocked) || busy || streaming}
          rows={1}
          className={cn(
            "min-h-[44px] max-h-[220px] w-full resize-none bg-transparent py-2.5 pr-2 text-[15px] leading-relaxed",
            "text-foreground placeholder:text-muted-foreground outline-none ring-0",
            "disabled:cursor-not-allowed"
          )}
        />

        <div className="flex shrink-0 items-center gap-0.5 pb-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl text-muted-foreground hover:text-foreground"
            onClick={() => fileInputRef.current?.click()}
            disabled={Boolean(blocked) || busy || streaming}
            aria-label="Attach file"
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl text-muted-foreground hover:text-foreground"
            onClick={() => imageInputRef.current?.click()}
            disabled={Boolean(blocked) || busy || streaming}
            aria-label="Attach image"
          >
            <ImageIcon className="h-4 w-4" />
          </Button>
          {streaming ? (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="h-9 w-9 rounded-xl shrink-0 border border-border"
              onClick={handleStop}
              aria-label="Stop generation"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={!canSend}
              size="icon"
              className="h-9 w-9 rounded-xl shrink-0"
              aria-label="Send"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <input
          ref={imageInputRef}
          type="file"
          multiple
          onChange={handleImageSelect}
          className="hidden"
          accept="image/*"
        />
      </form>
    </div>
  );
}
