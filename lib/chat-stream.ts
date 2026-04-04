import { newId, useChatStore, useModelStore, useSettingsStore } from "@/lib/store";
import {
  fetchChatResponse,
  parseSseChunk,
  type ApiChatMessage,
} from "@/lib/stream-chat";
import {
  getActiveStreamController,
  setActiveStreamController,
} from "@/lib/stream-controller";

export function stopActiveChatStream(): void {
  getActiveStreamController()?.abort();
}

export function isStreamActive(): boolean {
  return getActiveStreamController() !== null;
}

export async function runAssistantStream(options: {
  chatId: string;
  assistantMessageId: string;
  messagesForAPI: ApiChatMessage[];
  model: string;
  apiKey: string;
}): Promise<void> {
  const { chatId, assistantMessageId, messagesForAPI, model, apiKey } =
    options;

  stopActiveChatStream();
  const ac = new AbortController();
  setActiveStreamController(ac);
  const signal = ac.signal;

  useChatStore.getState().updateMessage(chatId, assistantMessageId, {
    content: "",
    isStreaming: true,
    stopped: false,
  });

  let assistantText = "";

  try {
    const response = await fetchChatResponse(
      messagesForAPI,
      model,
      apiKey,
      signal
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(errText || `Request failed (${response.status})`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let sseBuffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      sseBuffer = parseSseChunk(sseBuffer, decoder.decode(value, { stream: true }), (chunk) => {
        assistantText += chunk;
        useChatStore.getState().updateMessage(chatId, assistantMessageId, {
          content: assistantText,
        });
      });
    }

    useChatStore.getState().updateMessage(chatId, assistantMessageId, {
      isStreaming: false,
    });
  } catch (e) {
    if (signal.aborted) {
      useChatStore.getState().updateMessage(chatId, assistantMessageId, {
        isStreaming: false,
        stopped: true,
        content:
          assistantText.trim().length > 0
            ? assistantText
            : "Generation stopped.",
      });
    } else {
      console.error("Chat stream error:", e);
      useChatStore.getState().updateMessage(chatId, assistantMessageId, {
        isStreaming: false,
        content:
          "Sorry — something went wrong. Check your API key in Settings or try again.",
      });
    }
  } finally {
    if (getActiveStreamController() === ac) setActiveStreamController(null);
  }
}

export function buildApiMessagesFromChat(
  messages: Array<{
    role: "user" | "assistant";
    content: string;
    images?: string[];
  }>
): ApiChatMessage[] {
  return messages.map((m) => ({
    role: m.role,
    content: m.content,
    ...(m.images?.length ? { images: m.images } : {}),
  }));
}

/** Remove last assistant bubble and stream a new reply (same user context). */
export function regenerateLastResponse(chatId: string): void {
  const { apiKey } = useSettingsStore.getState();
  const { selectedModel } = useModelStore.getState();
  if (!apiKey) return;

  stopActiveChatStream();

  const removed = useChatStore.getState().removeLastAssistant(chatId);
  if (!removed) return;

  const assistantId = newId();
  useChatStore.getState().addMessageWithId({
    id: assistantId,
    role: "assistant",
    content: "",
    isStreaming: true,
    model: selectedModel,
  });

  const chat = useChatStore.getState().chats.find((c) => c.id === chatId);
  if (!chat) return;

  const messagesForAPI = buildApiMessagesFromChat(
    chat.messages
      .filter((m) => m.id !== assistantId)
      .map((m) => ({
        role: m.role,
        content: m.content,
        images: m.images,
      }))
  );

  void runAssistantStream({
    chatId,
    assistantMessageId: assistantId,
    messagesForAPI,
    model: selectedModel,
    apiKey,
  });
}
