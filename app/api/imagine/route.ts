import { NextRequest, NextResponse } from 'next/server';
import { createXAIService } from '@/lib/xai';

export async function POST(request: NextRequest) {
  try {
    const { prompt, apiKey } = await request.json();

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 400 }
      );
    }

    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Prompt is required and must be a string' },
        { status: 400 }
      );
    }

    const xaiService = createXAIService(apiKey);

    const response = await xaiService.imagine({
      prompt,
      model: 'grok-imagine',
    });

    return NextResponse.json({
      imageUrl: response.data[0]?.url,
      revisedPrompt: response.data[0]?.revised_prompt,
    });
  } catch (error) {
    console.error('Imagine API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate image' },
      { status: 500 }
    );
  }
}