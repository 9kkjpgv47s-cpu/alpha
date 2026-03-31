"use client";

import { useState, useRef, FormEvent, useEffect, KeyboardEvent } from "react";
import { useChatStore, useModelStore, useSettingsStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Paperclip, Image as ImageIcon, Loader2, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

const MAX_TEXTAREA = 200;

type ChatInputProps = {
  disabled?: boolean;
  showHint?: boolean;
};

export function ChatInput({ disabled = false, showHint = false }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { currentChatId, addMessage } = useChatStore();
  const { selectedModel } = useModelStore();
  const { apiKey } = useSettingsStore();

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA)}px`;
  }, [message]);

  const sendMessage = async () => {
    if (
      disabled ||
      (!message.trim() && attachments.length === 0 && images.length === 0)
    )
      return;
    if (!currentChatId || !apiKey) return;

    const userMessage = {
      role: "user" as const,
      content: message,
      attachments: attachments.length > 0 ? attachments : undefined,
      images: images.length > 0 ? images : undefined,
    };

    addMessage(userMessage);

    setMessage("");
    setAttachments([]);
    setImages([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    setIsLoading(true);

    try {
      const currentChat = useChatStore.getState().chats.find((c) => c.id === currentChatId);
      if (!currentChat) return;

      const messagesForAPI = currentChat.messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
        images: msg.images,
      }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: messagesForAPI,
          model: selectedModel,
          apiKey,
        }),
      });

      if (!response.ok) throw new Error("Failed to send message");

      const reader = response.body?.getReader();
      if (!reader) return;

      let assistantMessage = "";
      const decoder = new TextDecoder();

      addMessage({
        role: "assistant",
        content: "",
        isStreaming: true,
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") break;

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                assistantMessage += parsed.content;
                const currentMessages =
                  useChatStore.getState().chats.find((c) => c.id === currentChatId)?.messages || [];
                const updatedMessages = currentMessages.map((msg, index) =>
                  index === currentMessages.length - 1 && msg.isStreaming
                    ? { ...msg, content: assistantMessage }
                    : msg
                );
                useChatStore.setState((state) => ({
                  chats: state.chats.map((chat) =>
                    chat.id === currentChatId ? { ...chat, messages: updatedMessages } : chat
                  ),
                }));
              }
            } catch {
              /* ignore partial JSON */
            }
          }
        }
      }

      const finalMessages =
        useChatStore.getState().chats.find((c) => c.id === currentChatId)?.messages || [];
      const updated = finalMessages.map((msg, index) =>
        index === finalMessages.length - 1 && msg.isStreaming
          ? { ...msg, isStreaming: false }
          : msg
      );
      useChatStore.setState((state) => ({
        chats: state.chats.map((chat) =>
          chat.id === currentChatId ? { ...chat, messages: updated } : chat
        ),
      }));
    } catch (error) {
      console.error("Error sending message:", error);
      addMessage({
        role: "assistant",
        content: "Sorry — something went wrong sending that message. Check your API key in Settings.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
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
  const canSend =
    !blocked &&
    !isLoading &&
    (message.trim().length > 0 || attachments.length > 0 || images.length > 0);

  return (
    <div className="space-y-2">
      {showHint && (
        <p className="text-center text-[11px] text-muted-foreground">
          {!apiKey
            ? "Add your xAI API key in Settings to send messages."
            : "Enter to send · Shift+Enter for new line"}
        </p>
      )}

      {(attachments.length > 0 || images.length > 0) && (
        <div className="flex flex-wrap gap-1.5 px-1">
          {attachments.map((file, index) => (
            <span
              key={`f-${index}`}
              className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              {file.name}
            </span>
          ))}
          {images.map((_, index) => (
            <span
              key={`i-${index}`}
              className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              Image {index + 1}
            </span>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={cn(
          "relative flex items-end gap-2 rounded-2xl border border-border bg-muted/40 p-2 pl-3 shadow-sm backdrop-blur-sm transition-[box-shadow,border-color]",
          "focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/20",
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
          disabled={Boolean(blocked) || isLoading}
          rows={1}
          className={cn(
            "min-h-[44px] max-h-[200px] w-full resize-none bg-transparent py-2.5 pr-2 text-[15px] leading-relaxed",
            "text-foreground placeholder:text-muted-foreground outline-none ring-0",
            "disabled:cursor-not-allowed"
          )}
        />

        <div className="flex shrink-0 items-center gap-0.5 pb-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl text-muted-foreground"
            onClick={() => fileInputRef.current?.click()}
            disabled={Boolean(blocked) || isLoading}
            aria-label="Attach file"
          >
            <Paperclip className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl text-muted-foreground"
            onClick={() => imageInputRef.current?.click()}
            disabled={Boolean(blocked) || isLoading}
            aria-label="Attach image"
          >
            <ImageIcon className="h-4 w-4" />
          </Button>
          <Button
            type="submit"
            disabled={!canSend}
            size="icon"
            className="h-9 w-9 rounded-xl shrink-0"
            aria-label="Send"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </Button>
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
