import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { 
  Send, 
  MessageSquare, 
  Users, 
  LogOut, 
  Hash, 
  Menu, 
  X,
  AlertCircle,
  Clock
} from 'lucide-react';

// Socket Server URL
const SOCKET_SERVER_URL = import.meta.env.VITE_SOCKET_SERVER_URL || 'http://localhost:5001';

// Custom inline SVG avatars for the user to select from
const AVATARS = {
  'cyan-cyber': (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="32" fill="url(#grad-cyan)" />
      <circle cx="32" cy="24" r="10" fill="#ffffff" />
      <path d="M16 48C16 39.1634 23.1634 32 32 32C40.8366 32 48 39.1634 48 48H16Z" fill="#ffffff" opacity="0.9" />
      <defs>
        <linearGradient id="grad-cyan" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#06b6d4" />
          <stop offset="1" stopColor="#0891b2" />
        </linearGradient>
      </defs>
    </svg>
  ),
  'purple-nebula': (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="32" fill="url(#grad-purple)" />
      <rect x="22" y="15" width="20" height="18" rx="4" fill="#ffffff" />
      <rect x="18" y="21" width="28" height="4" rx="2" fill="#ffffff" opacity="0.7" />
      <path d="M12 47C12 38.1634 20.9543 31 32 31C43.0457 31 52 38.1634 52 47H12Z" fill="#ffffff" opacity="0.9" />
      <defs>
        <linearGradient id="grad-purple" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
    </svg>
  ),
  'pink-cosmic': (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="32" fill="url(#grad-pink)" />
      <polygon points="32,13 45,28 19,28" fill="#ffffff" />
      <path d="M14 48C14 38.0589 22.0589 30 32 30C41.9411 30 50 38.0589 50 48H14Z" fill="#ffffff" opacity="0.9" />
      <defs>
        <linearGradient id="grad-pink" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ec4899" />
          <stop offset="1" stopColor="#db2777" />
        </linearGradient>
      </defs>
    </svg>
  ),
  'emerald-matrix': (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="32" cy="32" r="32" fill="url(#grad-emerald)" />
      <circle cx="32" cy="22" r="9" fill="#ffffff" />
      <circle cx="28" cy="21" r="1.5" fill="#10b981" />
      <circle cx="36" cy="21" r="1.5" fill="#10b981" />
      <path d="M18 46C18 37.7157 24.2843 31 32 31C39.7157 31 46 37.7157 46 46H18Z" fill="#ffffff" opacity="0.9" />
      <defs>
        <linearGradient id="grad-emerald" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#10b981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
    </svg>
  )
};

const ROOMS = ['General', 'Tech Talk', 'Random'];

export default function App() {
  // Authentication & Login States
  const [username, setUsername] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('cyan-cyber');
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('aurachat_user');
    return saved ? JSON.parse(saved) : null;
  });

  // App & Connection States
  const [room, setRoom] = useState('General');
  const [messages, setMessages] = useState([]);
  const [activeUsers, setActiveUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState({}); // id -> username
  const [messageText, setMessageText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Initialize Socket.io client
  useEffect(() => {
    if (!user) return;

    // Connect to server
    const socket = io(SOCKET_SERVER_URL, {
      reconnectionAttempts: 5,
      timeout: 5000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      setErrorMsg('');
      // Join Room
      socket.emit('join-room', {
        username: user.username,
        avatar: user.avatar,
        room: room
      });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('connect_error', () => {
      setIsConnected(false);
      setErrorMsg('Failed to connect to the server. Please check if backend is running.');
    });

    // 1. Listen for room history
    socket.on('room-history', (history) => {
      setMessages(history);
    });

    // 2. Listen for received messages
    socket.on('message-received', (message) => {
      setMessages((prev) => [...prev, message]);
    });

    // 3. Listen for users joining
    socket.on('user-joined', (info) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `system-${Date.now()}-${Math.random()}`,
          isSystem: true,
          text: info.message
        }
      ]);
    });

    // 4. Listen for users leaving
    socket.on('user-left', (info) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `system-${Date.now()}-${Math.random()}`,
          isSystem: true,
          text: info.message
        }
      ]);
      // Remove from typing if they were typing
      setTypingUsers((prev) => {
        const next = { ...prev };
        delete next[info.id];
        return next;
      });
    });

    // 5. Listen for room users list
    socket.on('room-users', (usersList) => {
      setActiveUsers(usersList);
    });

    // 6. Listen for typing events
    socket.on('user-typing', (data) => {
      setTypingUsers((prev) => ({
        ...prev,
        [data.id]: data.username
      }));
    });

    socket.on('user-stop-typing', (data) => {
      setTypingUsers((prev) => {
        const next = { ...prev };
        delete next[data.id];
        return next;
      });
    });

    // 7. Error messages
    socket.on('error-msg', (data) => {
      setErrorMsg(data.message);
    });

    return () => {
      socket.disconnect();
    };
  }, [user, room]);

  // Scroll to bottom of chat when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  // Handle Login Form
  const handleLogin = (e) => {
    e.preventDefault();
    if (!username.trim()) return;

    const userData = {
      username: username.trim(),
      avatar: selectedAvatar
    };

    localStorage.setItem('aurachat_user', JSON.stringify(userData));
    setUser(userData);
  };

  // Handle Log Out
  const handleLogout = () => {
    localStorage.removeItem('aurachat_user');
    setUser(null);
    setMessages([]);
    setActiveUsers([]);
    setTypingUsers({});
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  };

  // Handle Send Message
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageText.trim() || !socketRef.current) return;

    // Send message to server
    socketRef.current.emit('send-message', { text: messageText });
    setMessageText('');

    // Emit stop typing
    socketRef.current.emit('stop-typing');
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  // Handle KeyPress and Typing Status
  const handleInputChange = (e) => {
    setMessageText(e.target.value);

    if (!socketRef.current) return;

    // Emit typing status
    socketRef.current.emit('typing');

    // Debounce/Timeout to stop typing
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current.emit('stop-typing');
    }, 1500);
  };

  // Switch Chat Rooms
  const handleRoomChange = (newRoom) => {
    if (newRoom === room) return;
    setRoom(newRoom);
    setMessages([]);
    setTypingUsers({});
    setIsMobileSidebarOpen(false);
  };

  // Format timestamp (HH:MM AM/PM)
  const formatTime = (isoString) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  // If not logged in, show Login Screen
  if (!user) {
    return (
      <div className="app-container">
        <div className="bg-glow-container">
          <div className="bg-glow-blob bg-glow-blob-1"></div>
          <div className="bg-glow-blob bg-glow-blob-2"></div>
        </div>

        <form className="login-container" onSubmit={handleLogin}>
          <div className="login-logo">
            <MessageSquare size={32} />
          </div>
          <h1 className="login-title">AuraChat</h1>
          <p className="login-subtitle">Connect instantly. Live simply.</p>

          <div className="form-group">
            <label className="form-label">Username</label>
            <input 
              type="text" 
              className="form-input" 
              placeholder="Enter your handle..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={20}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Choose Avatar</label>
            <div className="avatar-selector-grid">
              {Object.keys(AVATARS).map((avKey) => (
                <div 
                  key={avKey} 
                  className={`avatar-option ${selectedAvatar === avKey ? 'selected' : ''}`}
                  onClick={() => setSelectedAvatar(avKey)}
                >
                  {AVATARS[avKey]}
                </div>
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary">
            Enter Chatroom
          </button>
        </form>
      </div>
    );
  }

  // Active Typing Status List
  const typingList = Object.values(typingUsers);

  return (
    <div className="app-container">
      {/* Background Blurs */}
      <div className="bg-glow-container">
        <div className="bg-glow-blob bg-glow-blob-1"></div>
        <div className="bg-glow-blob bg-glow-blob-2"></div>
      </div>

      <div className="glass-panel">
        
        {/* Mobile Sidebar Overlay Backdrop */}
        <div 
          className={`sidebar-backdrop ${isMobileSidebarOpen ? 'active' : ''}`}
          onClick={() => setIsMobileSidebarOpen(false)}
        ></div>

        {/* Sidebar Panel */}
        <aside className={`chat-sidebar ${isMobileSidebarOpen ? 'mobile-open' : ''}`}>
          
          {/* Header Profile */}
          <div className="sidebar-header">
            <div className="user-profile">
              <div className="user-avatar">
                {AVATARS[user.avatar]}
              </div>
              <div className="user-details">
                <span className="username">{user.username}</span>
                <span className="user-status">
                  <span className={`status-dot ${isConnected ? 'pulsing' : ''}`}></span>
                  {isConnected ? 'Online' : 'Connecting...'}
                </span>
              </div>
            </div>
            
            <button className="btn-logout" title="Log Out" onClick={handleLogout}>
              <LogOut size={18} />
            </button>
          </div>

          {/* Rooms Section */}
          <div className="sidebar-section">
            <span className="section-title">Rooms</span>
            <div className="room-list">
              {ROOMS.map((r) => (
                <div 
                  key={r} 
                  className={`room-item ${room === r ? 'active' : ''}`}
                  onClick={() => handleRoomChange(r)}
                >
                  <Hash size={16} />
                  <span>{r}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Active Users list */}
          <div className="sidebar-section">
            <span className="section-title">Online ({activeUsers.length})</span>
            <div className="users-list">
              {activeUsers.map((activeUser) => (
                <div key={activeUser.id} className="online-user-item">
                  <div className="online-avatar" style={{ width: 24, height: 24 }}>
                    {AVATARS[activeUser.avatar]}
                  </div>
                  <span className="username">
                    {activeUser.username} {activeUser.id === socketRef.current?.id && '(You)'}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </aside>

        {/* Chat Conversation Panel */}
        <main className="chat-main">
          
          {/* Top Header */}
          <header className="chat-header">
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <button 
                className="mobile-menu-btn" 
                onClick={() => setIsMobileSidebarOpen(true)}
              >
                <Menu size={22} />
              </button>
              
              <div className="header-info">
                <h2 className="room-heading">
                  <Hash size={20} className="text-purple" style={{ color: 'var(--accent-purple)' }} />
                  {room}
                </h2>
                <span className="room-desc">
                  {room === 'General' && 'Lobby for everyone to hang out and talk.'}
                  {room === 'Tech Talk' && 'Programming, stacks, hacks, and algorithms.'}
                  {room === 'Random' && 'Memes, jokes, and off-topic conversations.'}
                </span>
              </div>
            </div>

            {/* Error notifications */}
            {errorMsg && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--accent-pink)', fontSize: '0.8rem' }}>
                <AlertCircle size={14} />
                <span>{errorMsg}</span>
              </div>
            )}
          </header>

          {/* Messages list */}
          <div className="chat-messages">
            {messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', opacity: 0.5 }}>
                <MessageSquare size={48} style={{ margin: '0 auto 12px', strokeWidth: 1.5 }} />
                <p style={{ fontSize: '0.9rem' }}>No messages yet in #{room}. Start the conversation!</p>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.isSystem) {
                  return (
                    <div key={msg.id} className="system-msg">
                      {msg.text}
                    </div>
                  );
                }

                const isOutgoing = msg.senderId === socketRef.current?.id;

                return (
                  <div key={msg.id} className={`message-wrapper ${isOutgoing ? 'outgoing' : 'incoming'}`}>
                    <div className="msg-avatar">
                      {AVATARS[msg.avatar]}
                    </div>
                    <div className="msg-content-box">
                      <div className="msg-meta">
                        <span className="msg-username">{msg.username}</span>
                        <span className="msg-timestamp">
                          <Clock size={10} style={{ marginRight: 2, display: 'inline', verticalAlign: 'middle' }} />
                          {formatTime(msg.timestamp)}
                        </span>
                      </div>
                      <div className="msg-bubble">
                        {msg.text}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Typing Indicator Panel */}
          {typingList.length > 0 && (
            <div className="typing-indicator-container">
              <div className="typing-dots">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
              <span className="typing-text">
                {typingList.length === 1 
                  ? `${typingList[0]} is typing...` 
                  : `${typingList.slice(0, 2).join(', ')}${typingList.length > 2 ? ' and others' : ''} are typing...`}
              </span>
            </div>
          )}

          {/* Send Input Area */}
          <div className="chat-input-area">
            <form className="input-form" onSubmit={handleSendMessage}>
              <div className="input-wrapper">
                <input 
                  type="text" 
                  className="chat-input" 
                  placeholder={`Message #${room}...`}
                  value={messageText}
                  onChange={handleInputChange}
                  maxLength={500}
                />
              </div>
              <button type="submit" className="btn-send" disabled={!messageText.trim()}>
                <Send size={18} />
              </button>
            </form>
          </div>

        </main>
      </div>
    </div>
  );
}
