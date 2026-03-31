const XAI_API_BASE = 'https://api.x.ai/v1';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  images?: Array<{
    type: 'image_url';
    image_url: {
      url: string;
    };
  }>;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
}

export interface ChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ImagineRequest {
  prompt: string;
  model?: string;
}

export interface ImagineResponse {
  id: string;
  created: number;
  data: Array<{
    url: string;
    revised_prompt?: string;
  }>;
}

class XAIService {
  private apiKey: string;
  private isDemoMode: boolean;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.isDemoMode = !apiKey || !apiKey.startsWith('xai-');
    console.log('xAI Service created with API key starting with:', apiKey.substring(0, 10) + '...');
    console.log('Demo mode:', this.isDemoMode);
  }

  private async makeRequest(endpoint: string, body: any): Promise<any> {
    const response = await fetch(`${XAI_API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`xAI API error: ${response.status} ${error}`);
    }

    return response.json();
  }

  private generateDemoResponse(userMessage: string): string {
    const responses = [
      "Hello! I'm Grok, built by xAI. I'm here to help you with any questions you might have. What would you like to know?",
      "That's an interesting question! As an AI built by xAI, I'm designed to be helpful and maximally truthful. Let me think about that...",
      "I understand what you're asking. Here's my perspective on that topic...",
      "Great question! Let me break this down for you step by step...",
      "I'm happy to help with that. Based on what I know, here's what I can tell you...",
      "That's a fascinating topic! As Grok, I have access to a wide range of knowledge. Let me share some insights...",
      "I appreciate you asking that. Here's what I think about this subject...",
      "Let me provide you with a comprehensive answer to your question...",
    ];

    // Simple keyword-based responses
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      return "Hello! Nice to meet you. I'm Grok, created by xAI to be a helpful and truthful AI assistant. How can I assist you today?";
    }

    if (lowerMessage.includes('how are you')) {
      return "I'm doing well, thank you for asking! As an AI, I'm always ready to help and learn. How are you doing today?";
    }

    if (lowerMessage.includes('what is xai') || lowerMessage.includes('who built you')) {
      return "xAI is the company that built me! Founded by Elon Musk, xAI is focused on understanding the universe and creating AI that's truthful, helpful, and safe. I'm their first major AI model.";
    }

    if (lowerMessage.includes('weather')) {
      return "I don't have real-time access to weather data, but I can suggest checking a weather app or website for the most current conditions. If you tell me your location, I can give you general information about the climate there.";
    }

    if (lowerMessage.includes('joke')) {
      return "Why don't scientists trust atoms? Because they make up everything! 😄 Would you like to hear another one?";
    }

    // Return a random response for other messages
    return responses[Math.floor(Math.random() * responses.length)];
  }

  async chat(request: ChatRequest): Promise<ChatResponse> {
    if (this.isDemoMode) {
      // Return demo response
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API delay
      const lastMessage = request.messages[request.messages.length - 1];
      const demoResponse = this.generateDemoResponse(lastMessage?.content || '');
      return {
        id: 'demo-' + Date.now(),
        object: 'chat.completion',
        created: Date.now(),
        model: request.model,
        choices: [{
          index: 0,
          message: {
            role: 'assistant',
            content: demoResponse
          },
          finish_reason: 'stop'
        }],
        usage: {
          prompt_tokens: 100,
          completion_tokens: 50,
          total_tokens: 150
        }
      };
    }
    return this.makeRequest('/chat/completions', request);
  }

  async imagine(request: ImagineRequest): Promise<ImagineResponse> {
    return this.makeRequest('/images/generations', request);
  }

  async *chatStream(request: ChatRequest): AsyncGenerator<string, void, unknown> {
    if (this.isDemoMode) {
      // Demo streaming response
      const lastMessage = request.messages[request.messages.length - 1];
      const demoResponse = this.generateDemoResponse(lastMessage?.content || '');

      // Simulate streaming by yielding chunks
      const words = demoResponse.split(' ');
      for (let i = 0; i < words.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 50)); // Simulate typing delay
        yield words[i] + ' ';
      }
      return;
    }

    const response = await fetch(`${XAI_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ ...request, stream: true }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`xAI API error: ${response.status} ${error}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Failed to get response reader');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              return;
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                yield content;
              }
            } catch (e) {
              // Ignore parsing errors for incomplete chunks
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}

export const createXAIService = (apiKey: string) => new XAIService(apiKey);