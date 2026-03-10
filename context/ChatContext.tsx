import React, { createContext, useContext, useState, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Contact {
  cryptId: string;
  addedAt: number;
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
  loadContacts: (userId: string) => Promise<void>;
  loadChats: (userId: string) => Promise<void>;
  addContact: (userId: string, contactCryptId: string) => Promise<void>;
  removeContact: (userId: string, contactCryptId: string) => Promise<void>;
  getOrCreateChat: (userId: string, contactCryptId: string) => Promise<Chat>;
  getMessages: (chatId: string) => Promise<Message[]>;
  sendMessage: (chatId: string, senderId: string, text: string) => Promise<void>;
  unlockChat: (chatId: string) => void;
  lockChat: (chatId: string) => void;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function useChatContext(): ChatContextType {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used within ChatProvider");
  return ctx;
}

function chatId(a: string, b: string): string {
  return [a, b].sort().join("__");
}

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [unlockedChatIds, setUnlockedChatIds] = useState<Set<string>>(new Set());

  const loadContacts = useCallback(async (userId: string) => {
    try {
      const data = await AsyncStorage.getItem(`fc:contacts:${userId}`);
      setContacts(data ? JSON.parse(data) : []);
    } catch {
      setContacts([]);
    }
  }, []);

  const loadChats = useCallback(async (userId: string) => {
    try {
      const data = await AsyncStorage.getItem(`fc:chats:${userId}`);
      setChats(data ? JSON.parse(data) : []);
    } catch {
      setChats([]);
    }
  }, []);

  const addContact = useCallback(async (userId: string, contactCryptId: string) => {
    const data = await AsyncStorage.getItem(`fc:contacts:${userId}`);
    const list: Contact[] = data ? JSON.parse(data) : [];
    if (list.some((c) => c.cryptId === contactCryptId)) return;
    const updated = [...list, { cryptId: contactCryptId, addedAt: Date.now() }];
    await AsyncStorage.setItem(`fc:contacts:${userId}`, JSON.stringify(updated));
    setContacts(updated);
  }, []);

  const removeContact = useCallback(async (userId: string, contactCryptId: string) => {
    const data = await AsyncStorage.getItem(`fc:contacts:${userId}`);
    const list: Contact[] = data ? JSON.parse(data) : [];
    const updated = list.filter((c) => c.cryptId !== contactCryptId);
    await AsyncStorage.setItem(`fc:contacts:${userId}`, JSON.stringify(updated));
    setContacts(updated);
  }, []);

  const getOrCreateChat = useCallback(async (userId: string, contactCryptId: string): Promise<Chat> => {
    const cid = chatId(userId, contactCryptId);
    const data = await AsyncStorage.getItem(`fc:chats:${userId}`);
    const list: Chat[] = data ? JSON.parse(data) : [];
    const existing = list.find((c) => c.id === cid);
    if (existing) return existing;

    const newChat: Chat = {
      id: cid,
      participantIds: [userId, contactCryptId],
      createdAt: Date.now(),
    };

    const updatedList = [...list, newChat];
    await AsyncStorage.setItem(`fc:chats:${userId}`, JSON.stringify(updatedList));

    const otherData = await AsyncStorage.getItem(`fc:chats:${contactCryptId}`);
    const otherList: Chat[] = otherData ? JSON.parse(otherData) : [];
    if (!otherList.find((c) => c.id === cid)) {
      await AsyncStorage.setItem(`fc:chats:${contactCryptId}`, JSON.stringify([...otherList, newChat]));
    }

    setChats(updatedList);
    return newChat;
  }, []);

  const getMessages = useCallback(async (cid: string): Promise<Message[]> => {
    try {
      const data = await AsyncStorage.getItem(`fc:messages:${cid}`);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }, []);

  const sendMessage = useCallback(async (cid: string, senderId: string, text: string) => {
    const data = await AsyncStorage.getItem(`fc:messages:${cid}`);
    const messages: Message[] = data ? JSON.parse(data) : [];
    const newMsg: Message = {
      id: genId(),
      senderId,
      text,
      timestamp: Date.now(),
      chatId: cid,
    };
    const updated = [...messages, newMsg];
    await AsyncStorage.setItem(`fc:messages:${cid}`, JSON.stringify(updated));

    const updateChatList = async (uid: string) => {
      const chatData = await AsyncStorage.getItem(`fc:chats:${uid}`);
      const chatList: Chat[] = chatData ? JSON.parse(chatData) : [];
      const updatedChats = chatList.map((c) =>
        c.id === cid ? { ...c, lastMessage: text, lastTimestamp: newMsg.timestamp } : c
      );
      await AsyncStorage.setItem(`fc:chats:${uid}`, JSON.stringify(updatedChats));
    };

    const participants = cid.split("__");
    await Promise.all(participants.map(updateChatList));

    setChats((prev) =>
      prev.map((c) =>
        c.id === cid ? { ...c, lastMessage: text, lastTimestamp: newMsg.timestamp } : c
      )
    );
  }, []);

  const unlockChat = useCallback((cid: string) => {
    setUnlockedChatIds((prev) => new Set([...prev, cid]));
  }, []);

  const lockChat = useCallback((cid: string) => {
    setUnlockedChatIds((prev) => {
      const next = new Set(prev);
      next.delete(cid);
      return next;
    });
  }, []);

  return (
    <ChatContext.Provider
      value={{
        contacts,
        chats,
        unlockedChatIds,
        loadContacts,
        loadChats,
        addContact,
        removeContact,
        getOrCreateChat,
        getMessages,
        sendMessage,
        unlockChat,
        lockChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
