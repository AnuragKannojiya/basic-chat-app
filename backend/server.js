import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors({
  origin: '*', // Allow all origins for dev simplicity
  methods: ['GET', 'POST']
}));
app.use(express.json());

// Basic health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// In-memory state
// users map: socket.id -> { username, avatar, room, joinedAt }
const users = new Map();

// rooms message history: roomName -> Array of message objects
const roomsHistory = {
  'General': [],
  'Tech Talk': [],
  'Random': []
};

// Maximum messages to keep in memory per room
const MAX_HISTORY = 100;

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);

  // 1. Join Room Event
  socket.on('join-room', ({ username, avatar, room }) => {
    // Validate inputs
    if (!username || !room) {
      socket.emit('error-msg', { message: 'Username and room are required.' });
      return;
    }

    // Leave current room if already in one
    const existingUser = users.get(socket.id);
    if (existingUser) {
      socket.leave(existingUser.room);
      // Notify old room
      socket.to(existingUser.room).emit('user-left', {
        id: socket.id,
        username: existingUser.username,
        message: `${existingUser.username} left the room.`
      });
    }

    // Join new room
    socket.join(room);
    
    // Store user data
    users.set(socket.id, {
      id: socket.id,
      username,
      avatar,
      room,
      joinedAt: new Date().toISOString()
    });

    console.log(`👤 User "${username}" joined room [${room}]`);

    // Send history of the joined room to the user who just joined
    socket.emit('room-history', roomsHistory[room] || []);

    // Broadcast user join alert to the room (except sender)
    socket.to(room).emit('user-joined', {
      id: socket.id,
      username,
      avatar,
      message: `${username} joined the chat!`
    });

    // Send current list of active users in the room to everyone in the room
    sendRoomUsers(room);
  });

  // 2. Send Message Event
  socket.on('send-message', ({ text }) => {
    const user = users.get(socket.id);
    if (!user) {
      socket.emit('error-msg', { message: 'User session not found. Please log in again.' });
      return;
    }

    const messageData = {
      id: `${user.room}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      senderId: socket.id,
      username: user.username,
      avatar: user.avatar,
      text,
      timestamp: new Date().toISOString()
    };

    // Store in history
    if (!roomsHistory[user.room]) {
      roomsHistory[user.room] = [];
    }
    roomsHistory[user.room].push(messageData);

    // Keep history capped
    if (roomsHistory[user.room].length > MAX_HISTORY) {
      roomsHistory[user.room].shift();
    }

    // Emit to everyone in the room (including sender)
    io.to(user.room).emit('message-received', messageData);
  });

  // 3. Typing Indicators
  socket.on('typing', () => {
    const user = users.get(socket.id);
    if (user) {
      socket.to(user.room).emit('user-typing', {
        id: socket.id,
        username: user.username
      });
    }
  });

  socket.on('stop-typing', () => {
    const user = users.get(socket.id);
    if (user) {
      socket.to(user.room).emit('user-stop-typing', {
        id: socket.id
      });
    }
  });

  // 4. Disconnect Event
  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`🔌 User disconnected: ${user.username} (${socket.id})`);
      
      // Notify everyone in the room
      socket.to(user.room).emit('user-left', {
        id: socket.id,
        username: user.username,
        message: `${user.username} left the chat.`
      });

      // Remove from map
      users.delete(socket.id);

      // Update room users list
      sendRoomUsers(user.room);
    } else {
      console.log(`🔌 Anonymous socket disconnected: ${socket.id}`);
    }
  });
});

// Helper: send active users list in a room
function sendRoomUsers(room) {
  const roomUsers = Array.from(users.values()).filter(u => u.room === room);
  io.to(room).emit('room-users', roomUsers);
}

// Start Server
httpServer.listen(PORT, () => {
  console.log(`🚀 Real-Time Chat Server running on port ${PORT}`);
});
