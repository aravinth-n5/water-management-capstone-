import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Fab, Paper, Typography, TextField, IconButton,
  Divider, Avatar, Chip, CircularProgress, Tooltip, Zoom
} from '@mui/material';
import {
  Chat as ChatIcon,
  Close as CloseIcon,
  Send as SendIcon,
  SmartToy as BotIcon,
  Person as PersonIcon,
  Minimize as MinimizeIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import API from '../api';
import authService from '../services/authService';

const QUICK_REPLIES = [
  '💧 Water timing',
  '📍 Zone status',
  '🚰 Report a leak',
  '📋 My complaint',
  '💰 My bill',
  '💡 Save water tips',
];

const formatTime = (date) =>
  new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const MessageBubble = ({ msg }) => {
  const isBot = msg.sender === 'BOT';
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: isBot ? 'flex-start' : 'flex-end',
        mb: 1.5,
        alignItems: 'flex-end',
        gap: 1,
      }}
    >
      {isBot && (
        <Avatar sx={{ width: 30, height: 30, bgcolor: 'primary.main', mb: 0.5 }}>
          <BotIcon sx={{ fontSize: 16 }} />
        </Avatar>
      )}
      <Box sx={{ maxWidth: '78%' }}>
        <Paper
          elevation={0}
          sx={{
            p: '10px 14px',
            borderRadius: isBot ? '4px 16px 16px 16px' : '16px 4px 16px 16px',
            bgcolor: isBot ? 'grey.100' : 'primary.main',
            color: isBot ? 'text.primary' : '#fff',
            boxShadow: isBot
              ? '0 1px 4px rgba(0,0,0,0.08)'
              : '0 2px 8px rgba(33,150,243,0.25)',
          }}
        >
          <Typography
            variant="body2"
            sx={{
              whiteSpace: 'pre-wrap',
              lineHeight: 1.65,
              fontFamily: 'inherit',
              '& strong': { fontWeight: 700 },
            }}
          >
            {msg.text.split(/(\*\*.*?\*\*)/).map((part, i) =>
              part.startsWith('**') && part.endsWith('**')
                ? <strong key={i}>{part.slice(2, -2)}</strong>
                : part
            )}
          </Typography>
        </Paper>
        <Typography
          variant="caption"
          color="text.disabled"
          sx={{ mt: 0.3, display: 'block', textAlign: isBot ? 'left' : 'right', px: 0.5 }}
        >
          {formatTime(msg.timestamp)}
        </Typography>
      </Box>
      {!isBot && (
        <Avatar sx={{ width: 30, height: 30, bgcolor: 'secondary.main', mb: 0.5 }}>
          <PersonIcon sx={{ fontSize: 16 }} />
        </Avatar>
      )}
    </Box>
  );
};

const Chatbot = () => {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'BOT',
      text: "👋 Hi! I'm **AquaBot**, your Smart Water Assistant.\n\nHow can I help you today?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadHistory = async () => {
    const user = authService.getUser();
    if (!user) return;
    setHistoryLoading(true);
    try {
      const res = await API.get('/api/chatbot/history');
      if (res.data && res.data.length > 0) {
        const mapped = res.data.map((msg) => ({
          id: msg.id,
          sender: msg.sender,
          text: msg.message,
          timestamp: new Date(msg.sentAt),
        }));
        setMessages(mapped);
      }
    } catch (err) {
      console.error("Failed to load chat history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadHistory();
      scrollToBottom();
      setUnread(0);
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [open]);

  useEffect(() => {
    if (open) {
      scrollToBottom();
    }
  }, [messages]);

  const addMessage = (sender, text) => {
    setMessages((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), sender, text, timestamp: new Date() },
    ]);
  };

  const sendMessage = async (text) => {
    const msg = (text || input).trim();
    if (!msg) return;

    setInput('');
    addMessage('USER', msg);
    setLoading(true);

    try {
      const res = await API.post('/api/chatbot/message', { message: msg });
      addMessage('BOT', res.data.reply);
      if (!open) setUnread((n) => n + 1);
    } catch (err) {
      addMessage(
        'BOT',
        "⚠️ I'm having trouble connecting right now. Please try again in a moment."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: 1,
        sender: 'BOT',
        text: "👋 Hi! I'm **AquaBot**, your Smart Water Assistant.\n\nHow can I help you today?",
        timestamp: new Date(),
      },
    ]);
    setUnread(0);
  };

  return (
    <>
      {/* Floating FAB */}
      <Zoom in>
        <Box sx={{ position: 'fixed', bottom: 28, right: 28, zIndex: 1400 }}>
          {unread > 0 && !open && (
            <Box
              sx={{
                position: 'absolute',
                top: -6,
                right: -6,
                bgcolor: 'error.main',
                color: '#fff',
                borderRadius: '50%',
                width: 22,
                height: 22,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                fontWeight: 700,
                zIndex: 1401,
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              }}
            >
              {unread}
            </Box>
          )}
          <Tooltip title="AquaBot — Water Assistant" placement="left">
            <Fab
              color="primary"
              aria-label="chatbot"
              onClick={() => {
                setOpen(!open);
                setMinimized(false);
              }}
              sx={{
                width: 60,
                height: 60,
                boxShadow: '0 8px 24px rgba(33,150,243,0.4)',
                background: open
                  ? 'linear-gradient(135deg, #1565C0, #0D47A1)'
                  : 'linear-gradient(135deg, #2196F3, #1976D2)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'scale(1.08)',
                  boxShadow: '0 12px 32px rgba(33,150,243,0.5)',
                },
              }}
            >
              {open ? <CloseIcon /> : <ChatIcon sx={{ fontSize: 28 }} />}
            </Fab>
          </Tooltip>
        </Box>
      </Zoom>

      {/* Chat Window */}
      <Zoom in={open && !minimized}>
        <Paper
          elevation={16}
          sx={{
            position: 'fixed',
            bottom: 100,
            right: 28,
            width: { xs: 'calc(100vw - 40px)', sm: 380 },
            height: 520,
            borderRadius: 4,
            overflow: 'hidden',
            display: open && !minimized ? 'flex' : 'none',
            flexDirection: 'column',
            zIndex: 1399,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          }}
        >
          {/* Header */}
          <Box
            sx={{
              background: 'linear-gradient(135deg, #1976D2, #0D47A1)',
              p: 2,
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 38, height: 38 }}>
              <BotIcon sx={{ color: '#fff' }} />
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle1" sx={{ color: '#fff', fontWeight: 700, lineHeight: 1.2 }}>
                AquaBot
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box
                  sx={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    bgcolor: '#69F0AE',
                    animation: 'pulse 2s infinite',
                    '@keyframes pulse': {
                      '0%': { opacity: 1 },
                      '50%': { opacity: 0.4 },
                      '100%': { opacity: 1 },
                    },
                  }}
                />
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Online
                </Typography>
              </Box>
            </Box>
            <Tooltip title="Clear chat">
              <IconButton size="small" onClick={handleClear} sx={{ color: 'rgba(255,255,255,0.7)' }}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Minimize">
              <IconButton
                size="small"
                onClick={() => setMinimized(true)}
                sx={{ color: 'rgba(255,255,255,0.7)' }}
              >
                <MinimizeIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Messages Area */}
          <Box
            sx={{
              flex: 1,
              overflowY: 'auto',
              p: 2,
              bgcolor: '#FAFBFC',
              '&::-webkit-scrollbar': { width: 4 },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'grey.300', borderRadius: 2 },
            }}
          >
            {historyLoading ? (
              <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%', gap: 1 }}>
                <CircularProgress size={28} />
                <Typography variant="caption" color="text.secondary">Loading conversation history...</Typography>
              </Box>
            ) : (
              messages.map((msg) => (
                <MessageBubble key={msg.id} msg={msg} />
              ))
            )}

            {loading && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <Avatar sx={{ width: 30, height: 30, bgcolor: 'primary.main' }}>
                  <BotIcon sx={{ fontSize: 16 }} />
                </Avatar>
                <Paper
                  elevation={0}
                  sx={{ p: '10px 16px', borderRadius: '4px 16px 16px 16px', bgcolor: 'grey.100' }}
                >
                  <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                    {[0, 1, 2].map((i) => (
                      <Box
                        key={i}
                        sx={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          bgcolor: 'primary.light',
                          animation: 'bounce 1.2s infinite',
                          animationDelay: `${i * 0.2}s`,
                          '@keyframes bounce': {
                            '0%, 80%, 100%': { transform: 'scale(0.8)', opacity: 0.5 },
                            '40%': { transform: 'scale(1.2)', opacity: 1 },
                          },
                        }}
                      />
                    ))}
                  </Box>
                </Paper>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </Box>

          {/* Quick Replies */}
          {messages.length <= 2 && (
            <>
              <Divider />
              <Box sx={{ p: 1.5, bgcolor: '#fff', display: 'flex', flexWrap: 'wrap', gap: 0.8 }}>
                {QUICK_REPLIES.map((qr) => (
                  <Chip
                    key={qr}
                    label={qr}
                    size="small"
                    clickable
                    onClick={() => sendMessage(qr)}
                    sx={{
                      fontSize: 11,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: 'primary.light',
                      color: 'primary.main',
                      bgcolor: 'primary.50',
                      '&:hover': { bgcolor: 'primary.100' },
                    }}
                  />
                ))}
              </Box>
            </>
          )}

          {/* Input Area */}
          <Divider />
          <Box
            sx={{
              p: 1.5,
              bgcolor: '#fff',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <TextField
              inputRef={inputRef}
              fullWidth
              size="small"
              placeholder="Type a message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              multiline
              maxRows={3}
              variant="outlined"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 3,
                  fontSize: 14,
                  '&.Mui-focused fieldset': { borderColor: 'primary.main', borderWidth: 2 },
                },
              }}
            />
            <IconButton
              color="primary"
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              sx={{
                bgcolor: 'primary.main',
                color: '#fff',
                width: 40,
                height: 40,
                borderRadius: 2,
                flexShrink: 0,
                '&:hover': { bgcolor: 'primary.dark' },
                '&.Mui-disabled': { bgcolor: 'grey.200', color: 'grey.400' },
                transition: 'all 0.2s',
              }}
            >
              {loading ? <CircularProgress size={16} sx={{ color: '#fff' }} /> : <SendIcon fontSize="small" />}
            </IconButton>
          </Box>
        </Paper>
      </Zoom>

      {/* Minimized strip */}
      {open && minimized && (
        <Paper
          elevation={8}
          onClick={() => setMinimized(false)}
          sx={{
            position: 'fixed',
            bottom: 100,
            right: 28,
            width: 220,
            borderRadius: 3,
            cursor: 'pointer',
            zIndex: 1399,
            overflow: 'hidden',
            background: 'linear-gradient(135deg, #1976D2, #0D47A1)',
            p: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            '&:hover': { transform: 'scale(1.02)', transition: '0.2s' },
          }}
        >
          <BotIcon sx={{ color: '#fff', fontSize: 20 }} />
          <Typography variant="body2" sx={{ color: '#fff', fontWeight: 600, flex: 1 }}>
            AquaBot
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Click to expand
          </Typography>
        </Paper>
      )}
    </>
  );
};

export default Chatbot;
