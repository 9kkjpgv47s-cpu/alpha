import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { Dexie } from "dexie";

export function newId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  model?: string;
  images?: string[];
  /** Filenames only — persisted; file bytes are not stored */
  attachmentNames?: string[];
  isStreaming?: boolean;
  /** Set when user stops generation */
  stopped?: boolean;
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

export const models: Model[] = [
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
  {
    id: "grok-4.20-multi-agent-0309",
    name: "grok-4.20-multi-agent-0309",
    displayName: "Grok 4.2 · Multi-agent",
  },
];

export const DEFAULT_MODEL_ID = models[0].id;

class ChatDatabase extends Dexie {
  chats!: Dexie.Table<Chat, string>;

  constructor() {
    super("AlphaChatDB");
    this.version(1).stores({
      chats: "id, title, createdAt, updatedAt",
    });
  }
}

const db = new ChatDatabase();

function shouldPersist(): boolean {
  try {
    const raw = localStorage.getItem("alpha-settings-storage");
    if (!raw) return true;
    const parsed = JSON.parse(raw) as { state?: { autoSave?: boolean } };
    return parsed.state?.autoSave !== false;
  } catch {
    return true;
  }
}

async function writeChatRow(chat: Chat): Promise<void> {
  if (!shouldPersist()) return;
  await db.chats.put(chat);
}

interface SettingsState {
  theme: "light" | "dark";
  voiceEnabled: boolean;
  apiKey: string;
  apiKeyConfigured: boolean;
  autoSave: boolean;

  setTheme: (theme: "light" | "dark") => void;
  toggleVoice: () => void;
  setApiKey: (apiKey: string) => void;
  setApiKeyConfigured: (configured: boolean) => void;
  toggleAutoSave: () => void;
  clearAllData: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: "dark",
      voiceEnabled: false,
      apiKey: "",
      apiKeyConfigured: false,
      autoSave: true,

      setTheme: (theme) => set({ theme }),
      toggleVoice: () => set((state) => ({ voiceEnabled: !state.voiceEnabled })),
      setApiKey: (apiKey: string) => {
        const cleanedKey = apiKey.replace(/^["']|["']$/g, "").trim();
        set({
          apiKey: cleanedKey,
          apiKeyConfigured: !!cleanedKey,
        });
      },
      setApiKeyConfigured: (configured) => set({ apiKeyConfigured: configured }),
      toggleAutoSave: () => set((state) => ({ autoSave: !state.autoSave })),
      clearAllData: async () => {
        await db.chats.clear();
        set({
          apiKey: "",
          apiKeyConfigured: false,
          voiceEnabled: false,
          autoSave: true,
        });
        useChatStore.setState({
          chats: [],
          currentChatId: null,
          error: null,
        });
        localStorage.clear();
      },
    }),
    {
      name: "alpha-settings-storage",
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

interface ModelState {
  selectedModel: string;
  isMultiAgentMode: boolean;

  setModel: (modelId: string) => void;
  toggleMultiAgentMode: () => void;
}

export const useModelStore = create<ModelState>()(
  persist(
    (set, get) => ({
      selectedModel: DEFAULT_MODEL_ID,
      isMultiAgentMode: false,

      setModel: (modelId: string) => {
        const multiId = models.find((m) => m.id.includes("multi-agent"))?.id;
        set({
          selectedModel: modelId,
          isMultiAgentMode: multiId ? modelId === multiId : false,
        });
      },

      toggleMultiAgentMode: () => {
        const multiId = models.find((m) => m.id.includes("multi-agent"))?.id;
        if (!multiId) return;
        const on = get().isMultiAgentMode;
        if (!on) {
          set({ selectedModel: multiId, isMultiAgentMode: true });
        } else {
          set({ selectedModel: DEFAULT_MODEL_ID, isMultiAgentMode: false });
        }
      },
    }),
    {
      name: "alpha-model-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

interface ChatState {
  chats: Chat[];
  currentChatId: string | null;
  isLoading: boolean;
  error: string | null;

  createChat: () => Promise<void>;
  loadChats: () => Promise<void>;
  selectChat: (chatId: string) => void;
  addMessage: (message: Omit<Message, "id" | "timestamp">) => string | null;
  addMessageWithId: (
    message: Omit<Message, "timestamp"> & { id: string }
  ) => string | null;
  updateMessage: (
    chatId: string,
    messageId: string,
    patch: Partial<Message>
  ) => void;
  removeLastAssistant: (chatId: string) => boolean;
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
          id: newId(),
          title: "New Chat",
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

        if (shouldPersist()) {
          await db.chats.add(newChat);
        }
        set((state) => ({
          chats: [...state.chats, newChat],
          currentChatId: newChat.id,
        }));
      },

      loadChats: async () => {
        set({ isLoading: true });
        try {
          const chats = await db.chats.orderBy("updatedAt").reverse().toArray();
          set({ chats, isLoading: false });
        } catch {
          set({ error: "Failed to load chats", isLoading: false });
        }
      },

      selectChat: (chatId: string) => {
        set({ currentChatId: chatId });
      },

      addMessageWithId: (message) => {
        const { currentChatId, chats } = get();
        if (!currentChatId) return null;

        const chat = chats.find((c) => c.id === currentChatId);
        const shouldNameChat =
          chat &&
          message.role === "user" &&
          chat.messages.length === 0 &&
          message.content.trim().length > 0;

        const newMessage: Message = {
          ...message,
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
        void writeChatRow({
          ...(row as Chat),
          messages: row?.messages || [],
          updatedAt: Date.now(),
          ...(titlePatch ? { title: titlePatch } : {}),
        });

        return newMessage.id;
      },

      addMessage: (message) => {
        const id = newId();
        return get().addMessageWithId({ ...message, id });
      },

      updateMessage: (chatId, messageId, patch) => {
        const { chats } = get();
        const updatedChats = chats.map((c) => {
          if (c.id !== chatId) return c;
          return {
            ...c,
            messages: c.messages.map((m) =>
              m.id === messageId ? { ...m, ...patch } : m
            ),
            updatedAt: Date.now(),
          };
        });
        set({ chats: updatedChats });
        const row = updatedChats.find((c) => c.id === chatId);
        if (row) void writeChatRow(row);
      },

      removeLastAssistant: (chatId) => {
        const { chats } = get();
        const chat = chats.find((c) => c.id === chatId);
        if (!chat || chat.messages.length === 0) return false;
        const last = chat.messages[chat.messages.length - 1];
        if (last.role !== "assistant") return false;

        const trimmed = chat.messages.slice(0, -1);
        const updatedChats = chats.map((c) =>
          c.id === chatId
            ? { ...c, messages: trimmed, updatedAt: Date.now() }
            : c
        );
        set({ chats: updatedChats });
        const row = updatedChats.find((c) => c.id === chatId);
        if (row) void writeChatRow(row);
        return true;
      },

      updateChatTitle: async (chatId: string, title: string) => {
        const updatedChats = get().chats.map((chat) =>
          chat.id === chatId ? { ...chat, title, updatedAt: Date.now() } : chat
        );
        set({ chats: updatedChats });
        if (shouldPersist()) {
          await db.chats.update(chatId, { title, updatedAt: Date.now() });
        }
      },

      deleteChat: async (chatId: string) => {
        const updatedChats = get().chats.filter((chat) => chat.id !== chatId);
        set({
          chats: updatedChats,
          currentChatId:
            get().currentChatId === chatId ? null : get().currentChatId,
        });
        if (shouldPersist()) {
          await db.chats.delete(chatId);
        }
      },

      clearChats: async () => {
        set({ chats: [], currentChatId: null });
        if (shouldPersist()) {
          await db.chats.clear();
        }
      },

      exportChats: async () => {
        const chats = get().chats;
        return JSON.stringify(chats, null, 2);
      },

      importChats: async (jsonData: string) => {
        try {
          const importedChats: Chat[] = JSON.parse(jsonData);
          for (const chat of importedChats) {
            if (shouldPersist()) await db.chats.put(chat);
          }
          if (shouldPersist()) await get().loadChats();
          else set({ chats: importedChats });
        } catch {
          set({ error: "Failed to import chats" });
        }
      },
    }),
    {
      name: "alpha-chat-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        currentChatId: state.currentChatId,
      }),
    }
  )
);
