import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq, and, or, like, desc } from "drizzle-orm";
import { createHash, randomBytes } from "crypto";
import { fcUsers, fcContacts, fcMessages, FreqUser, FreqContact, FreqMessage } from "@shared/schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool);

export function hashPassword(password: string, cryptId: string): string {
  return createHash("sha256")
    .update(`${password}:${cryptId}:freqchat_v1`)
    .digest("hex");
}

export function generateFrequencyKey(): string {
  return randomBytes(32).toString("hex");
}

export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

export function genId(): string {
  return randomBytes(12).toString("hex");
}

export function deriveChatId(a: string, b: string): string {
  return [a, b].sort().join("__");
}

export async function createUser(cryptId: string, password: string): Promise<{ user: FreqUser; frequencyKey: string }> {
  const frequencyKey = generateFrequencyKey();
  const passwordHash = hashPassword(password, cryptId);
  const user: FreqUser = {
    cryptId,
    passwordHash,
    frequencyKey,
    createdAt: Date.now(),
  };
  await db.insert(fcUsers).values(user);
  return { user, frequencyKey };
}

export async function getUserByCryptId(cryptId: string): Promise<FreqUser | null> {
  const rows = await db.select().from(fcUsers).where(eq(fcUsers.cryptId, cryptId));
  return rows[0] ?? null;
}

export async function getUserByFrequencyKey(key: string): Promise<FreqUser | null> {
  const rows = await db.select().from(fcUsers).where(eq(fcUsers.frequencyKey, key));
  return rows[0] ?? null;
}

export async function searchUsers(query: string, excludeId: string): Promise<FreqUser[]> {
  const rows = await db
    .select()
    .from(fcUsers)
    .where(like(fcUsers.cryptId, `%${query}%`));
  return rows.filter((u) => u.cryptId !== excludeId);
}

export async function getContacts(userId: string): Promise<FreqContact[]> {
  return db.select().from(fcContacts).where(eq(fcContacts.userId, userId));
}

export async function addContact(userId: string, contactId: string): Promise<void> {
  await db
    .insert(fcContacts)
    .values({ userId, contactId, addedAt: Date.now() })
    .onConflictDoNothing();
}

export async function removeContact(userId: string, contactId: string): Promise<void> {
  await db
    .delete(fcContacts)
    .where(and(eq(fcContacts.userId, userId), eq(fcContacts.contactId, contactId)));
}

export async function getChats(userId: string): Promise<any[]> {
  const contacts = await getContacts(userId);
  const chatIds = contacts.map((c) => deriveChatId(userId, c.contactId));

  const chats: any[] = [];
  for (const cid of chatIds) {
    const lastMsgRows = await db
      .select()
      .from(fcMessages)
      .where(eq(fcMessages.chatId, cid))
      .orderBy(desc(fcMessages.timestamp))
      .limit(1);

    const participants = cid.split("__");
    chats.push({
      id: cid,
      participantIds: participants,
      lastMessage: lastMsgRows[0]?.text ?? null,
      lastTimestamp: lastMsgRows[0]?.timestamp ?? null,
      createdAt: contacts.find((c) => deriveChatId(userId, c.contactId) === cid)?.addedAt ?? 0,
    });
  }
  return chats;
}

export async function getMessages(chatId: string): Promise<FreqMessage[]> {
  return db
    .select()
    .from(fcMessages)
    .where(eq(fcMessages.chatId, chatId))
    .orderBy(fcMessages.timestamp);
}

export async function createMessage(chatId: string, senderId: string, text: string): Promise<FreqMessage> {
  const msg: FreqMessage = {
    id: genId(),
    chatId,
    senderId,
    text,
    timestamp: Date.now(),
  };
  await db.insert(fcMessages).values(msg);
  return msg;
}
