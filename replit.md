# FreqChat — Encrypted Messenger

A polished Expo React Native encrypted messaging app with real-time live chat backed by PostgreSQL and WebSockets.

## Architecture

- **Frontend**: Expo React Native (Expo Router file-based routing), TypeScript
- **Backend**: Express.js + Node.js (port 5000), TypeScript
- **Database**: PostgreSQL (Replit built-in) via Drizzle ORM
- **Real-time**: WebSocket server (`ws` package) at `/ws` path

## Key Features

- **CryptID identity**: Users register with `id-xxx` format IDs
- **Dual login**: CryptID + password OR 64-char frequency hash key
- **Encrypted chat UX**: Lock screen per-chat — user must enter password or frequency key to decrypt view
- **Live real-time messaging**: WebSocket pushes new messages to all connected chat participants instantly
- **Contact system**: Search users by CryptID, add/remove contacts
- **Pearl-white glassmorphism design**: `#EEF4FF` background, `#00AAFF` neon blue, frosted glass cards

## Design

- Color palette in `constants/colors.ts`
- Animated hexagonal SVG logo in `components/FreqLogo.tsx`
- `#EEF4FF` pearl background, `#00AAFF` neon blue primary, silver-grey accents
- Glassmorphism cards with `rgba(0,170,255,0.18)` borders

## Authentication

- Passwords hashed server-side with SHA-256: `sha256(password + ":" + cryptId + ":freqchat_v1")`
- Session tokens: 32-byte random hex stored in in-memory Map on server
- Token passed as `X-Auth-Token` header on all API requests
- Token stored in AsyncStorage on client (loaded on app start)
- Frequency key: 32-byte random hex, stored in DB and AsyncStorage

## Database Schema (PostgreSQL)

Tables: `fc_users`, `fc_contacts`, `fc_messages`
- `fc_users(crypt_id PK, password_hash, frequency_key UNIQUE, created_at)`
- `fc_contacts(user_id, contact_id, added_at, PRIMARY KEY(user_id, contact_id))`
- `fc_messages(id PK, chat_id, sender_id, text, timestamp)`
- Chat IDs: `sort([userId1, userId2]).join("__")`

## API Endpoints

- `POST /api/auth/register` — register with cryptId + password
- `POST /api/auth/login` — login with cryptId + password
- `POST /api/auth/login-key` — login with 64-char frequency key
- `POST /api/auth/verify` — verify password or frequency key (for chat unlock)
- `GET /api/auth/me` — get current user
- `POST /api/auth/logout` — invalidate session
- `GET /api/users/search?q=...` — search users by CryptID
- `GET /api/contacts` — get contact list
- `POST /api/contacts` — add contact
- `DELETE /api/contacts/:contactId` — remove contact
- `GET /api/chats` — get chat list
- `POST /api/chats` — get/create chat with contact
- `GET /api/chats/:chatId/messages` — get messages
- `POST /api/chats/:chatId/messages` — send message (+ WebSocket push)

## WebSocket

- Connect: `wss://{domain}/ws?token={authToken}`
- Server pushes: `{ type: "NEW_MESSAGE", chatId, message }` to all chat participants

## File Structure

```
app/
  index.tsx           # Landing page with animated FreqLogo
  (auth)/
    login.tsx         # Login with CryptID+password or frequency key
    register.tsx      # Registration with CryptID + password
  (main)/
    _layout.tsx       # Tab layout (Chats, Contacts, Profile)
    chats.tsx         # Chat list
    contacts.tsx      # Contact management + user search
    profile.tsx       # User identity + frequency key reveal
  chat/[id].tsx       # Chat screen with lock/unlock + real-time messages

components/
  FreqLogo.tsx        # Animated hexagonal logo with color shift
  ErrorBoundary.tsx

context/
  AuthContext.tsx     # Auth state + API calls
  ChatContext.tsx     # Chat/contacts state + WebSocket connection

lib/
  auth-token.ts       # Token storage (AsyncStorage + in-memory)
  query-client.ts     # React Query client + apiRequest helper
  ws-client.ts        # WebSocket connection manager

server/
  index.ts            # Express app setup
  routes.ts           # All REST routes + WebSocket server
  storage.ts          # Database operations via Drizzle ORM

shared/
  schema.ts           # Drizzle ORM schema definitions
```

## Workflows

- `Start Backend`: `npm run server:dev` (port 5000)
- `Start Frontend`: `npm run expo:dev` (port 8081)
