import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import {
  hashPassword,
  generateToken,
  deriveChatId,
  createUser,
  getUserByCryptId,
  getUserByFrequencyKey,
  searchUsers,
  getContacts,
  addContact,
  removeContact,
  getChats,
  getMessages,
  createMessage,
} from "./storage";

declare global {
  namespace Express {
    interface Request {
      userId: string;
    }
  }
}

const sessions = new Map<string, string>();

const clients = new Map<string, Set<WebSocket>>();

function pushToUser(userId: string, payload: object) {
  const sockets = clients.get(userId);
  if (!sockets) return;
  const raw = JSON.stringify(payload);
  for (const ws of sockets) {
    if (ws.readyState === WebSocket.OPEN) ws.send(raw);
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers["x-auth-token"] as string | undefined;
  if (!token || !sessions.has(token)) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  req.userId = sessions.get(token)!;
  next();
}

function safePublicUser(user: any) {
  return { cryptId: user.cryptId, createdAt: user.createdAt };
}

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws, req) => {
    try {
      const rawUrl = req.url ?? "";
      const params = new URLSearchParams(rawUrl.replace(/^.*\?/, ""));
      const token = params.get("token") ?? "";
      if (!token || !sessions.has(token)) {
        ws.close(4001, "Unauthorized");
        return;
      }
      const userId = sessions.get(token)!;
      if (!clients.has(userId)) clients.set(userId, new Set());
      clients.get(userId)!.add(ws);

      ws.on("close", () => {
        clients.get(userId)?.delete(ws);
        if (clients.get(userId)?.size === 0) clients.delete(userId);
      });
    } catch {
      ws.close(4000, "Error");
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const { cryptId, password } = req.body as { cryptId: string; password: string };
      if (!cryptId || !password) return res.status(400).json({ error: "Missing fields" });
      if (!/^id-[a-z0-9]{3,}$/.test(cryptId)) {
        return res.status(400).json({ error: "CryptID must match id-xxx format" });
      }
      const existing = await getUserByCryptId(cryptId);
      if (existing) return res.status(409).json({ error: "CryptID already taken" });

      const { user, frequencyKey } = await createUser(cryptId, password);
      const token = generateToken();
      sessions.set(token, cryptId);

      return res.json({
        token,
        cryptId: user.cryptId,
        frequencyKey,
      });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { cryptId, password } = req.body as { cryptId: string; password: string };
      if (!cryptId || !password) return res.status(400).json({ error: "Missing fields" });

      const user = await getUserByCryptId(cryptId);
      if (!user) return res.status(401).json({ error: "Invalid CryptID or password" });

      const hash = hashPassword(password, cryptId);
      if (hash !== user.passwordHash) {
        return res.status(401).json({ error: "Invalid CryptID or password" });
      }

      const token = generateToken();
      sessions.set(token, cryptId);
      return res.json({ token, cryptId: user.cryptId });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/login-key", async (req, res) => {
    try {
      const { frequencyKey } = req.body as { frequencyKey: string };
      if (!frequencyKey) return res.status(400).json({ error: "Missing frequency key" });

      const user = await getUserByFrequencyKey(frequencyKey.trim());
      if (!user) return res.status(401).json({ error: "Invalid frequency key" });

      const token = generateToken();
      sessions.set(token, user.cryptId);
      return res.json({ token, cryptId: user.cryptId });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/verify", requireAuth, async (req, res) => {
    try {
      const { password, frequencyKey } = req.body as { password?: string; frequencyKey?: string };
      const user = await getUserByCryptId(req.userId);
      if (!user) return res.status(404).json({ error: "User not found" });

      if (password) {
        const hash = hashPassword(password, req.userId);
        return res.json({ valid: hash === user.passwordHash });
      }
      if (frequencyKey) {
        return res.json({ valid: frequencyKey.trim() === user.frequencyKey });
      }
      return res.status(400).json({ error: "Provide password or frequencyKey" });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const user = await getUserByCryptId(req.userId);
      if (!user) return res.status(404).json({ error: "User not found" });
      return res.json(safePublicUser(user));
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/auth/logout", requireAuth, (req, res) => {
    const token = req.headers["x-auth-token"] as string;
    sessions.delete(token);
    return res.json({ ok: true });
  });

  app.get("/api/users/search", requireAuth, async (req, res) => {
    try {
      const q = (req.query.q as string) ?? "";
      if (!q) return res.json([]);
      const users = await searchUsers(q, req.userId);
      return res.json(users.slice(0, 20).map(safePublicUser));
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/contacts", requireAuth, async (req, res) => {
    try {
      const contacts = await getContacts(req.userId);
      const users = await Promise.all(
        contacts.map((c) => getUserByCryptId(c.contactId))
      );
      return res.json(
        users
          .filter(Boolean)
          .map((u) => ({ cryptId: u!.cryptId, addedAt: contacts.find((c) => c.contactId === u!.cryptId)?.addedAt }))
      );
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/contacts", requireAuth, async (req, res) => {
    try {
      const { contactId } = req.body as { contactId: string };
      if (!contactId) return res.status(400).json({ error: "Missing contactId" });
      if (contactId === req.userId) return res.status(400).json({ error: "Cannot add yourself" });

      const contact = await getUserByCryptId(contactId);
      if (!contact) return res.status(404).json({ error: "User not found" });

      await addContact(req.userId, contactId);
      return res.json({ cryptId: contact.cryptId });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/contacts/:contactId", requireAuth, async (req, res) => {
    try {
      await removeContact(req.userId, req.params.contactId);
      return res.json({ ok: true });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/chats", requireAuth, async (req, res) => {
    try {
      const chats = await getChats(req.userId);
      return res.json(chats);
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/chats", requireAuth, async (req, res) => {
    try {
      const { contactId } = req.body as { contactId: string };
      if (!contactId) return res.status(400).json({ error: "Missing contactId" });

      const chatId = deriveChatId(req.userId, contactId);
      return res.json({ id: chatId, participantIds: chatId.split("__") });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/chats/:chatId/messages", requireAuth, async (req, res) => {
    try {
      const { chatId } = req.params;
      if (!chatId.split("__").includes(req.userId)) {
        return res.status(403).json({ error: "Forbidden" });
      }
      const msgs = await getMessages(chatId);
      return res.json(msgs);
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/chats/:chatId/messages", requireAuth, async (req, res) => {
    try {
      const { chatId } = req.params;
      const { text } = req.body as { text: string };

      if (!chatId.split("__").includes(req.userId)) {
        return res.status(403).json({ error: "Forbidden" });
      }
      if (!text?.trim()) return res.status(400).json({ error: "Empty message" });

      const msg = await createMessage(chatId, req.userId, text.trim());

      const participants = chatId.split("__");
      for (const pid of participants) {
        pushToUser(pid, { type: "NEW_MESSAGE", chatId, message: msg });
      }

      return res.status(201).json(msg);
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  });

  return httpServer;
}
