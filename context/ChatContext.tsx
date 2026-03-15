import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { apiRequest } from "@/lib/query-client";
import { getAuthToken } from "@/lib/auth-token";
import { connectWS, disconnectWS, onWS } from "@/lib/ws-client";
import { useAuth } from "./AuthContext";

export interface Contact {
  cryptId: string;
  addedAt?: number;
  createdAt?: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
  chatId: string;
}

export interface Chat {
  id: string;
  participantIds: string[];
  lastMessage?: string;
  lastTimestamp?: number;
  createdAt: number;
}

interface ChatContextType {
  contacts: Contact[];
  chats: Chat[];
  unlockedChatIds: Set<string>;
  refreshContacts: () => Promise<void>;
  refreshChats: () => Promise<void>;
  searchUsers: (query: string) => Promise<Contact[]>;
  addContact: (contactId: string) => Promise<void>;
  removeContact: (contactId: string) => Promise<void>;
  getOrCreateChat: (contactId: string) => Promise<Chat>;
  getMessages: (chatId: string) => Promise<Message[]>;
  sendMessage: (chatId: string, text: string) => Promise<void>;
  unlockChat: (chatId: string) => void;
  lockChat: (chatId: string) => void;
  subscribeToChat: (chatId: string, cb: (msg: Message) => void) => () => void;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function useChatContext(): ChatContextType {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used within ChatProvider");
  return ctx;
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [unlockedChatIds, setUnlockedChatIds] = useState<Set<string>>(new Set());
  const chatListenersRef = useRef<Map<string, Set<(msg: Message) => void>>>(new Map());

  useEffect(() => {
    const token = getAuthToken();
    if (user && token) {
      connectWS(token);
      refreshContacts();
      refreshChats();
    } else {
      disconnectWS();
    }
    return () => {
      if (!user) disconnectWS();
    };
  }, [user?.cryptId]);

  useEffect(() => {
    const unsub = onWS("NEW_MESSAGE", (data: { chatId: string; message: Message }) => {
      const { chatId, message } = data;
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, lastMessage: message.text, lastTimestamp: message.timestamp }
            : c
        )
      );
      const fns = chatListenersRef.current.get(chatId);
      if (fns) for (const fn of fns) fn(message);
    });
    return unsub;
  }, []);

  const refreshContacts = useCallback(async () => {
    try {
      const res = await apiRequest("GET", "/api/contacts", undefined);
      const data = await res.json();
      setContacts(data);
    } catch {
      setContacts([]);
    }
  }, []);

  const refreshChats = useCallback(async () => {
    try {
      const res = await apiRequest("GET", "/api/chats", undefined);
      const data = await res.json();
      setChats(data);
    } catch {
      setChats([]);
    }
  }, []);

  const searchUsers = useCallback(async (query: string): Promise<Contact[]> => {
    if (!query.trim()) return [];
    try {
      const res = await apiRequest("GET", `/api/users/search?q=${encodeURIComponent(query)}`, undefined);
      return await res.json();
    } catch {
      return [];
    }
  }, []);

  const addContact = useCallback(async (contactId: string) => {
    await apiRequest("POST", "/api/contacts", { contactId });
    await refreshContacts();
    await refreshChats();
  }, [refreshContacts, refreshChats]);

  const removeContact = useCallback(async (contactId: string) => {
    await apiRequest("DELETE", `/api/contacts/${contactId}`, undefined);
    await refreshContacts();
    await refreshChats();
  }, [refreshContacts, refreshChats]);

  const getOrCreateChat = useCallback(async (contactId: string): Promise<Chat> => {
    const res = await apiRequest("POST", "/api/chats", { contactId });
    const chat = await res.json();
    await refreshChats();
    return chat;
  }, [refreshChats]);

  const getMessages = useCallback(async (chatId: string): Promise<Message[]> => {
    try {
      const res = await apiRequest("GET", `/api/chats/${encodeURIComponent(chatId)}/messages`, undefined);
      return await res.json();
    } catch {
      return [];
    }
  }, []);

  const sendMessage = useCallback(async (chatId: string, text: string) => {
    await apiRequest("POST", `/api/chats/${encodeURIComponent(chatId)}/messages`, { text });
  }, []);

  const unlockChat = useCallback((chatId: string) => {
    setUnlockedChatIds((prev) => new Set([...prev, chatId]));
  }, []);

  const lockChat = useCallback((chatId: string) => {
    setUnlockedChatIds((prev) => {
      const next = new Set(prev);
      next.delete(chatId);
      return next;
    });
  }, []);

  const subscribeToChat = useCallback((chatId: string, cb: (msg: Message) => void) => {
    if (!chatListenersRef.current.has(chatId)) {
      chatListenersRef.current.set(chatId, new Set());
    }
    chatListenersRef.current.get(chatId)!.add(cb);
    return () => {
      chatListenersRef.current.get(chatId)?.delete(cb);
    };
  }, []);

  return (
    <ChatContext.Provider
      value={{
        contacts,
        chats,
        unlockedChatIds,
        refreshContacts,
        refreshChats,
        searchUsers,
        addContact,
        removeContact,
        getOrCreateChat,
        getMessages,
        sendMessage,
        unlockChat,
        lockChat,
        subscribeToChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
