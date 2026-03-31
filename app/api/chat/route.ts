import { NextRequest, NextResponse } from 'next/server';
import { createXAIService, ChatMessage } from '@/lib/xai';

export async function POST(request: NextRequest) {
  try {
    const { messages, model, stream = true, apiKey } = await request.json();

    console.log('API route received apiKey length:', apiKey?.length || 0);
    console.log('API route received apiKey starts with:', apiKey?.substring(0, 10) + '...');
    console.log('API route received apiKey is valid format:', apiKey?.startsWith('xai-'));

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 400 }
      );
    }

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    console.log('Creating xAI service with API key starting with:', apiKey.substring(0, 10) + '...');
    const xaiService = createXAIService(apiKey);

    // Convert messages to xAI format
    const formattedMessages: ChatMessage[] = messages.map((msg: any) => ({
      role: msg.role,
      content: msg.content,
      ...(msg.images && { images: msg.images }),
    }));

    if (stream) {
      const streamResponse = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of xaiService.chatStream({
              model: model || 'grok-beta',
              messages: formattedMessages,
              temperature: 0.7,
            })) {
              controller.enqueue(`data: ${JSON.stringify({ content: chunk })}\n\n`);
            }
            controller.enqueue('data: [DONE]\n\n');
            controller.close();
          } catch (error) {
            controller.error(error);
          }
        },
      });

      return new NextResponse(streamResponse, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    } else {
      const response = await xaiService.chat({
        model: model || 'grok-beta',
        messages: formattedMessages,
        temperature: 0.7,
      });

      return NextResponse.json({
        content: response.choices[0]?.message?.content || '',
      });
    }
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}