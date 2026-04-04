"use client";

import { useEffect, useRef } from "react";
import { Message } from "@/lib/store";
import { MessageBubble } from "@/components/MessageBubble";

interface ChatMessagesProps {
  messages: Message[];
  chatId: string;
}

export function ChatMessages({ messages, chatId }: ChatMessagesProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div
      ref={containerRef}
      className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain custom-scrollbar"
    >
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        {messages.length === 0 ? (
          <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-muted-foreground">
              No messages yet
            </p>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground/90 leading-relaxed">
              Type below — your message stays put while you scroll history.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-6 sm:gap-8">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                chatId={chatId}
              />
            ))}
            <div ref={messagesEndRef} className="h-px w-full shrink-0" aria-hidden />
          </div>
        )}
      </div>
    </div>
  );
}
