import { pgTable, text, varchar, bigint, primaryKey } from "drizzle-orm/pg-core";

export const fcUsers = pgTable("fc_users", {
  cryptId: varchar("crypt_id", { length: 50 }).primaryKey(),
  passwordHash: text("password_hash").notNull(),
  frequencyKey: varchar("frequency_key", { length: 64 }).notNull().unique(),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
});

export const fcContacts = pgTable(
  "fc_contacts",
  {
    userId: varchar("user_id", { length: 50 }).notNull(),
    contactId: varchar("contact_id", { length: 50 }).notNull(),
    addedAt: bigint("added_at", { mode: "number" }).notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.userId, t.contactId] }) })
);

export const fcMessages = pgTable("fc_messages", {
  id: varchar("id", { length: 50 }).primaryKey(),
  chatId: text("chat_id").notNull(),
  senderId: varchar("sender_id", { length: 50 }).notNull(),
  text: text("text").notNull(),
  timestamp: bigint("timestamp", { mode: "number" }).notNull(),
});

export type FreqUser = typeof fcUsers.$inferSelect;
export type FreqContact = typeof fcContacts.$inferSelect;
export type FreqMessage = typeof fcMessages.$inferSelect;
