export type ApiChatMessage = {
  role: "user" | "assistant";
  content: string;
  images?: string[];
};

export async function fetchChatResponse(
  messages: ApiChatMessage[],
  model: string,
  apiKey: string,
  signal?: AbortSignal
): Promise<Response> {
  return fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, model, apiKey }),
    signal,
  });
}

/**
 * Parse SSE lines from the chat API (`data: {...}` / `data: [DONE]`).
 * Keeps incomplete lines in `buffer`.
 */
export function parseSseChunk(
  buffer: string,
  chunk: string,
  onContent: (text: string) => void
): string {
  let combined = buffer + chunk;
  const lines = combined.split("\n");
  const nextBuffer = lines.pop() ?? "";

  for (const line of lines) {
    if (!line.startsWith("data: ")) continue;
    const data = line.slice(6).trim();
    if (data === "[DONE]") continue;
    try {
      const parsed = JSON.parse(data) as { content?: string };
      if (parsed.content) onContent(parsed.content);
    } catch {
      /* partial JSON across chunks — wait for more */
    }
  }

  return nextBuffer;
}
