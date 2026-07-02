# AuraChat — Real-Time Glassmorphic Chat Application

AuraChat is a lightweight, high-performance real-time chat application featuring a gorgeous glassmorphic dark-theme UI. It is built using React (Vite) on the frontend and Node.js (Express + Socket.io) on the backend.

## 🚀 Features

- **Glassmorphism Design**: Sleek slate-dark panels, translucent borders, glowing neon purple/cyan blur blobs, and fluid message animations.
- **Interactive Login**: Log in with custom handles and choose from 4 vector/SVG avatars.
- **Multiple Chat Rooms**: Separate channels (`#General`, `#Tech Talk`, `#Random`) with segregated message histories and online user counters.
- **Live User Sync**: Sidebar displays active users connected in the current room.
- **Message Timestamps**: Timestamps indicating exactly when each message was received.
- **Real-Time Typing Indicators**: Broadcasts active updates (e.g., "Alice is typing...") when users are writing, complete with debouncing.
- **In-Memory Message Cache**: Retains the last 100 messages per room so new members instantly see recent conversations.

---

## 📁 Repository Structure

```
├── backend/
│   ├── package.json         # Backend dependencies (Express, Socket.io, cors)
│   └── server.js            # Node.js socket server handling connections, rooms, history, and typing
└── frontend/
    ├── index.html           # Main HTML shell loading Inter Google Fonts
    ├── vite.config.js       # Vite bundler configuration (dev server on port 3000)
    ├── package.json         # Frontend dependencies (React, Socket.io client, Lucide icons)
    └── src/
        ├── main.jsx         # App mounting entrypoint
        ├── index.css        # Rich Glassmorphic CSS design system
        └── App.jsx          # Chat client logic (login, online list, typing, message feed)
```

---

## 🛠️ Local Development Setup

### 1. Run the Backend Server
Navigate to the backend directory, install packages, and start the server:
```bash
cd backend
npm install
npm start
```
The server will boot up on port **`5001`**.

### 2. Run the Frontend Client
Navigate to the frontend directory, install packages, and start the Vite dev server:
```bash
cd frontend
npm install
npm run dev
```
The client will start on port **`3000`** (or `3001` if `3000` is occupied). Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 🌐 Deployment

The frontend of this application can be hosted on Vercel or similar static hosting providers. The WebSocket URL is configured to look for the backend on `localhost:5001` by default, but it can be overridden by adding the `VITE_SOCKET_SERVER_URL` environment variable pointing to your deployed socket server (e.g., on Render, Railway, or Fly.io).
