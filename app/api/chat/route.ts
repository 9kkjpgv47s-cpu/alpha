import { NextRequest, NextResponse } from "next/server";
import { createXAIService, ChatMessage } from "@/lib/xai";
import { DEFAULT_MODEL_ID } from "@/lib/store";

export async function POST(request: NextRequest) {
  try {
    const { messages, model, stream = true, apiKey } = await request.json();

    if (!apiKey) {
      return NextResponse.json({ error: "API key is required" }, { status: 400 });
    }

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Messages array is required" },
        { status: 400 }
      );
    }

    const xaiService = createXAIService(apiKey);

    const formattedMessages: ChatMessage[] = messages.map(
      (msg: {
        role: string;
        content: string;
        images?: string[];
      }) => ({
        role: msg.role as "user" | "assistant" | "system",
        content: msg.content,
        ...(msg.images?.length
          ? {
              images: msg.images.map((url: string) => ({
                type: "image_url" as const,
                image_url: { url },
              })),
            }
          : {}),
      })
    );

    const resolvedModel =
      typeof model === "string" && model.length > 0 ? model : DEFAULT_MODEL_ID;

    if (stream) {
      const streamResponse = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of xaiService.chatStream({
              model: resolvedModel,
              messages: formattedMessages,
              temperature: 0.7,
            })) {
              controller.enqueue(
                `data: ${JSON.stringify({ content: chunk })}\n\n`
              );
            }
            controller.enqueue("data: [DONE]\n\n");
            controller.close();
          } catch (error) {
            controller.error(error);
          }
        },
      });

      return new NextResponse(streamResponse, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    const response = await xaiService.chat({
      model: resolvedModel,
      messages: formattedMessages,
      temperature: 0.7,
    });

    return NextResponse.json({
      content: response.choices[0]?.message?.content || "",
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
