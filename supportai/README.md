# SupportAI – AI Customer Support & Lead Manager

An AI customer support assistant for small businesses. Customers message the business on **Telegram**, an **AI (Gemini)** replies instantly in **English, Hindi or Hinglish** using the business's products and FAQs, and customers who want to buy are marked as **leads**. The owner sees every chat **live** on a dashboard and can **take over from the AI** at any time.

**Tech stack:** React · Node.js · Express · MongoDB (Mongoose) · JWT · Socket.io · Redis · BullMQ · Telegram webhooks · Gemini API

## Features

- AI replies using the business's own products and FAQs
- Replies in the customer's language (English / Hindi / Hinglish)
- Lead detection with a score from 0 to 100 and a one-line summary
- Live inbox with Socket.io (no page refresh)
- Owner can take over a chat from the AI and hand it back
- Telegram webhook with secret check and duplicate protection
- AI replies run in a background job (BullMQ + Redis) with automatic retries
- Dashboard with conversations, leads and AI vs. owner replies
- Test chat page to try the bot without Telegram

## How it works

```
Customer sends a message on Telegram
        │
        ▼
Telegram calls our webhook  POST /api/webhooks/telegram/:businessId
   1. check the secret header
   2. save the message in MongoDB
   3. send it live to the dashboard (Socket.io)
   4. add a job to the queue (BullMQ + Redis)
   5. reply 200 OK to Telegram right away
        │
        ▼
Background worker picks up the job
   1. load the business's products/FAQs + last 20 messages
   2. ask Gemini for a reply (+ is this a lead?)
   3. send the reply to the customer on Telegram
   4. save it, update the lead info, send it live to the dashboard
```

**Why a queue?** The AI takes 1–3 seconds. Telegram expects the webhook to answer quickly, otherwise it sends the message again. So the webhook only does the fast work, and the slow AI call happens in the background, with retries if it fails.

## Project structure

```
server/src
├── index.js                 # starts Express, Socket.io and the worker
├── config/                  # MongoDB and Redis connections
├── models/                  # User, Business, Conversation, Message
├── middleware/auth.js       # checks the JWT
├── routes/
│   ├── auth.js              # register / login
│   ├── business.js          # profile, FAQs, products, connect Telegram, stats
│   ├── conversations.js     # inbox, chat, owner reply, AI/human mode, leads
│   ├── simulator.js         # test chat without Telegram
│   └── webhooks.js          # Telegram calls this
├── services/
│   ├── inbound.js           # what happens to every incoming message
│   ├── gemini.js            # AI prompt + reading the AI's answer
│   └── telegram.js          # sending messages with the Telegram API
├── queues/replyQueue.js     # the BullMQ queue
├── workers/replyWorker.js   # does the AI reply in the background
└── socket/index.js          # Socket.io: login check + one room per business

client/src
├── api.js                   # Axios with the JWT added automatically
├── context/                 # AuthContext (login), SocketContext (live updates)
└── pages/                   # Dashboard, Inbox, Leads, Settings, Test chat, Login, Register
```

## Running locally

You need: Node.js 18+, MongoDB, Redis and a free [Gemini API key](https://aistudio.google.com/apikey).

1. **Start MongoDB and Redis.** Easiest with Docker:
   ```bash
   docker compose up -d
   ```
   Or use free cloud versions: MongoDB Atlas and Upstash Redis. Put their URLs in `server/.env`.

2. **Backend**
   ```bash
   cd server
   cp .env.example .env     # add your GEMINI_API_KEY and any JWT_SECRET
   npm install
   npm run dev
   ```

3. **Frontend**
   ```bash
   cd client
   cp .env.example .env
   npm install
   npm run dev
   ```

4. Open http://localhost:5173, create an account, add a few products and FAQs in **Settings**, then chat on the **Test chat** page.

### Optional: connect a real Telegram bot

1. On Telegram, message **@BotFather**, send `/newbot` and copy the token.
2. Telegram needs a public HTTPS URL. Run `ngrok http 5000` and copy the `https://...` URL.
3. Set it as `PUBLIC_URL` in `server/.env` and restart the server.
4. In **Settings**, paste the bot token and click **Connect**.
5. Message your bot on Telegram and watch the chat appear in the Inbox.

## API

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/auth/register` | Create owner + business |
| POST | `/api/auth/login` | Log in, get a JWT |
| GET / PUT | `/api/business` | Get / update profile, FAQs, products |
| POST | `/api/business/telegram` | Connect a Telegram bot |
| GET | `/api/business/stats` | Dashboard numbers |
| GET | `/api/conversations` | Inbox list |
| GET | `/api/conversations/leads` | Only leads, highest score first |
| GET | `/api/conversations/:id/messages` | One chat |
| POST | `/api/conversations/:id/messages` | Owner sends a reply |
| PATCH | `/api/conversations/:id` | Change AI/human mode or lead status |
| GET / POST | `/api/simulator` | Test chat history / send a test message |
| POST | `/api/webhooks/telegram/:businessId` | Called by Telegram |

Socket.io event: `message:new` (sent to the dashboard for every new message).

## Ideas to improve

- Add WhatsApp as a second channel (same flow, new webhook)
- Run the worker as a separate process
- Add automated tests and rate limiting
