import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Dexie } from 'dexie';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  model?: string;
  attachments?: File[];
  images?: string[];
  codeBlocks?: CodeBlock[];
  searchResults?: SearchResult[];
  isStreaming?: boolean;
}

export interface CodeBlock {
  id: string;
  language: string;
  code: string;
  output?: string;
  executed?: boolean;
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface Model {
  id: string;
  name: string;
  displayName: string;
}

const models: Model[] = [
  {
    id: "grok-4.20-0309-reasoning",
    name: "grok-4.20-0309-reasoning",
    displayName: "Grok 4.2 · Reasoning",
  },
  {
    id: "grok-4-1-fast-reasoning",
    name: "grok-4-1-fast-reasoning",
    displayName: "Grok 4.1 · Fast reasoning",
  },
  {
    id: "grok-4.20-0309-non-reasoning",
    name: "grok-4.20-0309-non-reasoning",
    displayName: "Grok 4.2 · Fast",
  },
];

class ChatDatabase extends Dexie {
  chats!: Dexie.Table<Chat, string>;

  constructor() {
    super('AlphaChatDB');
    this.version(1).stores({
      chats: 'id, title, createdAt, updatedAt'
    });
  }
}

const db = new ChatDatabase();

interface ChatState {
  chats: Chat[];
  currentChatId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  createChat: () => Promise<void>;
  loadChats: () => Promise<void>;
  selectChat: (chatId: string) => void;
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void;
  updateChatTitle: (chatId: string, title: string) => Promise<void>;
  deleteChat: (chatId: string) => Promise<void>;
  clearChats: () => Promise<void>;
  exportChats: () => Promise<string>;
  importChats: (jsonData: string) => Promise<void>;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      chats: [],
      currentChatId: null,
      isLoading: false,
      error: null,

      createChat: async () => {
        const newChat: Chat = {
          id: Date.now().toString(),
          title: 'New Chat',
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        await db.chats.add(newChat);
        set(state => ({
          chats: [...state.chats, newChat],
          currentChatId: newChat.id,
        }));
      },

      loadChats: async () => {
        set({ isLoading: true });
        try {
          const chats = await db.chats.orderBy('updatedAt').reverse().toArray();
          set({ chats, isLoading: false });
        } catch (error) {
          set({ error: 'Failed to load chats', isLoading: false });
        }
      },

      selectChat: (chatId: string) => {
        set({ currentChatId: chatId });
      },

      addMessage: (message) => {
        const { currentChatId, chats } = get();
        if (!currentChatId) return;

        const chat = chats.find((c) => c.id === currentChatId);
        const shouldNameChat =
          chat &&
          message.role === "user" &&
          chat.messages.length === 0 &&
          message.content.trim().length > 0;

        const newMessage: Message = {
          ...message,
          id: Date.now().toString(),
          timestamp: Date.now(),
        };

        let titlePatch: string | undefined;
        if (shouldNameChat && message.content.trim()) {
          const t = message.content.trim();
          titlePatch = t.length > 52 ? `${t.slice(0, 52)}…` : t;
        }

        const updatedChats = chats.map((c) =>
          c.id === currentChatId
            ? {
                ...c,
                messages: [...c.messages, newMessage],
                updatedAt: Date.now(),
                ...(titlePatch ? { title: titlePatch } : {}),
              }
            : c
        );

        set({ chats: updatedChats });

        const row = updatedChats.find((c) => c.id === currentChatId);
        void db.chats.update(currentChatId, {
          messages: row?.messages || [],
          updatedAt: Date.now(),
          ...(titlePatch ? { title: titlePatch } : {}),
        });
      },

      updateChatTitle: async (chatId: string, title: string) => {
        const updatedChats = get().chats.map(chat =>
          chat.id === chatId ? { ...chat, title, updatedAt: Date.now() } : chat
        );
        set({ chats: updatedChats });
        await db.chats.update(chatId, { title, updatedAt: Date.now() });
      },

      deleteChat: async (chatId: string) => {
        const updatedChats = get().chats.filter(chat => chat.id !== chatId);
        set({ chats: updatedChats, currentChatId: get().currentChatId === chatId ? null : get().currentChatId });
        await db.chats.delete(chatId);
      },

      clearChats: async () => {
        set({ chats: [], currentChatId: null });
        await db.chats.clear();
      },

      exportChats: async () => {
        const chats = get().chats;
        return JSON.stringify(chats, null, 2);
      },

      importChats: async (jsonData: string) => {
        try {
          const importedChats: Chat[] = JSON.parse(jsonData);
          for (const chat of importedChats) {
            await db.chats.put(chat);
          }
          await get().loadChats();
        } catch (error) {
          set({ error: 'Failed to import chats' });
        }
      },
    }),
    {
      name: 'alpha-chat-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        currentChatId: state.currentChatId,
      }),
    }
  )
);

interface ModelState {
  selectedModel: string;
  isMultiAgentMode: boolean;

  // Actions
  setModel: (modelId: string) => void;
  toggleMultiAgentMode: () => void;
}

export const useModelStore = create<ModelState>()(
  persist(
    (set, get) => ({
      selectedModel: 'grok-4.20-0309-reasoning',
      isMultiAgentMode: false,

      setModel: (modelId: string) => {
        set({ selectedModel: modelId });
      },

      toggleMultiAgentMode: () => {
        const isMultiAgentMode = get().isMultiAgentMode;
        if (!isMultiAgentMode) {
          set({
            selectedModel: "grok-4.20-multi-agent-0309",
            isMultiAgentMode: true,
          });
        } else {
          set({
            selectedModel: "grok-4.20-0309-reasoning",
            isMultiAgentMode: false,
          });
        }
      },
    }),
    {
      name: 'alpha-model-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

interface SettingsState {
  theme: 'light' | 'dark';
  voiceEnabled: boolean;
  apiKey: string;
  apiKeyConfigured: boolean;
  autoSave: boolean;

  // Actions
  setTheme: (theme: 'light' | 'dark') => void;
  toggleVoice: () => void;
  setApiKey: (apiKey: string) => void;
  setApiKeyConfigured: (configured: boolean) => void;
  toggleAutoSave: () => void;
  clearAllData: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      voiceEnabled: false,
      apiKey: '',
      apiKeyConfigured: false,
      autoSave: true,

      setTheme: (theme) => set({ theme }),
      toggleVoice: () => set(state => ({ voiceEnabled: !state.voiceEnabled })),
      setApiKey: (apiKey: string) => {
        // Remove any quotes from beginning and end, then trim
        const cleanedKey = apiKey.replace(/^["']|["']$/g, '').trim();
        console.log('Store: Original API key length:', apiKey?.length || 0);
        console.log('Store: Original API key starts with:', apiKey?.substring(0, 20) + '...');
        console.log('Store: Cleaned API key length:', cleanedKey?.length || 0);
        console.log('Store: Cleaned API key starts with:', cleanedKey?.substring(0, 20) + '...');
        console.log('Store: Setting apiKeyConfigured to:', !!cleanedKey);
        set({
          apiKey: cleanedKey,
          apiKeyConfigured: !!cleanedKey
        });
        console.log('Store: API key set successfully');
      },
      setApiKeyConfigured: (configured) => set({ apiKeyConfigured: configured }),
      toggleAutoSave: () => set(state => ({ autoSave: !state.autoSave })),
      clearAllData: async () => {
        // Clear all chats
        await db.chats.clear();
        // Reset settings
        set({
          apiKey: '',
          apiKeyConfigured: false,
          voiceEnabled: false,
          autoSave: true,
        });
        // Clear local storage
        localStorage.clear();
      },
    }),
    {
      name: 'alpha-settings-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        voiceEnabled: state.voiceEnabled,
        apiKey: state.apiKey,
        apiKeyConfigured: state.apiKeyConfigured,
        autoSave: state.autoSave,
      }),
    }
  )
);

export { models };