import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Box, Drawer, List, ListItem, ListItemButton, 
  ListItemIcon, ListItemText, AppBar, Toolbar, 
  Typography, IconButton, Button, Avatar, Divider,
  Tooltip, Snackbar, Alert, Badge, Popover
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Opacity as WaterIcon,
  Warning as LeakIcon,
  Build as ToolIcon,
  People as ConsumerIcon,
  Logout as LogoutIcon,
  AccountCircle,
  Payment as BalanceIcon,
  RateReview as ComplaintIcon,
  Notifications as NotificationsIcon
} from '@mui/icons-material';
import authService from '../services/authService';
import { notificationAPI } from '../api/apiService';
import Chatbot from './Chatbot';

const drawerWidth = 260;

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = authService.getUser();
  const role = user?.role === 'ROLE_ADMIN' ? 'ADMIN' : 'USER';
  
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [anchorEl, setAnchorEl] = useState(null);

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationAPI.getUnreadCount();
      setUnreadCount(res.data);
    } catch (err) {
      console.warn("Error fetching unread count", err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await notificationAPI.getAll();
      setNotifications(res.data);
    } catch (err) {
      console.warn("Error fetching notifications", err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      
      const interval = setInterval(() => {
        fetchUnreadCount();
      }, 30000); // Poll count every 30 seconds
      
      const handleReadEvent = () => {
        fetchUnreadCount();
      };
      
      window.addEventListener('notification-read', handleReadEvent);
      
      return () => {
        clearInterval(interval);
        window.removeEventListener('notification-read', handleReadEvent);
      };
    }
  }, []);

  const handleBellClick = (event) => {
    setAnchorEl(event.currentTarget);
    fetchNotifications();
  };

  const handleClosePopover = () => {
    setAnchorEl(null);
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationAPI.markAsRead(notif.id);
        fetchNotifications();
        fetchUnreadCount();
        window.dispatchEvent(new Event('notification-read'));
      } catch (err) {
        console.warn("Error marking notification as read", err);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationAPI.markAllRead();
      fetchNotifications();
      fetchUnreadCount();
      window.dispatchEvent(new Event('notification-read'));
    } catch (err) {
      console.warn("Error marking all read", err);
    }
  };

  const getRelativeTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };
  
  const [notification, setNotification] = useState({ open: false, message: "", severity: "info" });

  useEffect(() => {
    const eventSource = new EventSource('http://localhost:8080/api/notifications/subscribe');
    
    const handleEvent = (event, severity = "info") => {
      setNotification({ open: true, message: event.data, severity });
    };

    eventSource.addEventListener('leakage', (e) => handleEvent(e, "error"));
    eventSource.addEventListener('leakage_update', (e) => handleEvent(e, "warning"));
    eventSource.addEventListener('maintenance', (e) => handleEvent(e, "info"));
    eventSource.addEventListener('maintenance_update', (e) => handleEvent(e, "success"));
    eventSource.addEventListener('bill', (e) => handleEvent(e, "info"));
    eventSource.addEventListener('bill_payment', (e) => handleEvent(e, "success"));
    eventSource.addEventListener('complaint', (e) => handleEvent(e, "warning"));
    eventSource.addEventListener('complaint_status', (e) => handleEvent(e, "success"));
    eventSource.addEventListener('zone', (e) => handleEvent(e, "info"));
    eventSource.addEventListener('zone_update', (e) => handleEvent(e, "info"));

    eventSource.onerror = () => {
      console.warn("SSE disconnected, EventSource will automatically retry reconnecting.");
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const menuItems = role === 'ADMIN' ? [
    { text: 'Dashboard', icon: <DashboardIcon />, path: '/dashboard' },
    { text: 'Zones', icon: <WaterIcon />, path: '/zones' },
    { text: 'Leakages', icon: <LeakIcon />, path: '/leakages' },
    { text: 'Maintenance', icon: <ToolIcon />, path: '/maintenance' },
    { text: 'Consumers', icon: <ConsumerIcon />, path: '/consumers' },
    { text: 'Billing', icon: <BalanceIcon />, path: '/bills' },
    { text: 'Complaints', icon: <ComplaintIcon />, path: '/complaints' },
  ] : [
    { text: 'My Profile', icon: <AccountCircle />, path: '/consumers' },
    { text: 'Payment & Bills', icon: <BalanceIcon />, path: '/bills' },
    { text: 'Zones', icon: <WaterIcon />, path: '/zones' },
    { text: 'Leakages', icon: <LeakIcon />, path: '/leakages' },
    { text: 'Support Tickets', icon: <ComplaintIcon />, path: '/complaints' },
  ];

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            borderRight: '1px solid rgba(0, 0, 0, 0.08)',
            background: 'linear-gradient(180deg, #174ea6 0%, #1a73e8 100%)',
            color: '#fff',
          },
        }}
      >
        <Box sx={{ p: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
          <WaterIcon sx={{ fontSize: 32, color: '#90caf9' }} />
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: -0.5 }}>
            SMART WATER
          </Typography>
        </Box>
        
        <Divider sx={{ bgcolor: 'rgba(255,255,255,0.1)', mb: 2 }} />

        <List sx={{ px: 2 }}>
          {menuItems.map((item) => (
            <ListItem key={item.text} disablePadding sx={{ mb: 1 }}>
              <ListItemButton
                onClick={() => navigate(item.path)}
                selected={location.pathname === item.path}
                sx={{
                  borderRadius: 2,
                  '&.Mui-selected': {
                    bgcolor: 'rgba(255,255,255,0.2)',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' },
                  },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
                }}
              >
                <ListItemIcon sx={{ color: 'inherit', minWidth: 40 }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} primaryTypographyProps={{ fontWeight: 500 }} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>

        <Box sx={{ mt: 'auto', p: 2 }}>
          <Button
            fullWidth
            variant="contained"
            color="error"
            startIcon={<LogoutIcon />}
            onClick={handleLogout}
            sx={{ borderRadius: 2, bgcolor: 'rgba(211, 47, 47, 0.8)', '&:hover': { bgcolor: '#d32f2f' } }}
          >
            Logout
          </Button>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box component="main" sx={{ flexGrow: 1, p: 4 }}>
        <AppBar 
          position="sticky" 
          elevation={0}
          sx={{ 
            bgcolor: 'rgba(255,255,255,0.8)', 
            backdropFilter: 'blur(8px)',
            borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
            mb: 4,
            borderRadius: 3
          }}
        >
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1, color: 'text.primary', fontWeight: 600 }}>
              {menuItems.find(i => i.path === location.pathname)?.text || 'Overview'}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              
              {user && (
                <Box>
                  <IconButton color="inherit" onClick={handleBellClick} sx={{ color: 'text.secondary' }}>
                    <Badge badgeContent={unreadCount} color="error">
                      <NotificationsIcon />
                    </Badge>
                  </IconButton>
                  <Popover
                    open={Boolean(anchorEl)}
                    anchorEl={anchorEl}
                    onClose={handleClosePopover}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                    PaperProps={{
                      sx: { 
                        width: 360, 
                        maxHeight: 400, 
                        borderRadius: 3, 
                        mt: 1.5, 
                        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                        zIndex: 1400
                      }
                    }}
                  >
                    <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Notifications</Typography>
                      {unreadCount > 0 && (
                        <Button size="small" onClick={handleMarkAllRead} sx={{ textTransform: 'none' }}>
                          Mark all as read
                        </Button>
                      )}
                    </Box>
                    <Divider />
                    <List sx={{ p: 0, maxHeight: 320, overflowY: 'auto' }}>
                      {notifications.length === 0 ? (
                        <ListItem sx={{ py: 3, justifyContent: 'center' }}>
                          <Typography variant="body2" color="text.secondary">No notifications</Typography>
                        </ListItem>
                      ) : (
                        notifications.map((notif) => (
                          <React.Fragment key={notif.id}>
                            <ListItem
                              button
                              onClick={() => {
                                handleNotificationClick(notif);
                                handleClosePopover();
                              }}
                              sx={{
                                py: 1.5,
                                px: 2,
                                display: 'flex',
                                alignItems: 'flex-start',
                                gap: 1.5,
                                bgcolor: notif.isRead ? 'transparent' : 'action.hover',
                                '&:hover': { bgcolor: 'action.selected' }
                              }}
                            >
                              <Box sx={{ flexGrow: 1 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <Typography variant="subtitle2" sx={{ fontWeight: notif.isRead ? 500 : 700 }}>
                                    {notif.title}
                                  </Typography>
                                  {!notif.isRead && (
                                    <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#1a73e8', display: 'inline-block' }} />
                                  )}
                                </Box>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                  {notif.message}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                  {getRelativeTime(notif.createdAt)}
                                </Typography>
                              </Box>
                            </ListItem>
                            <Divider />
                          </React.Fragment>
                        ))
                      )}
                    </List>
                  </Popover>
                </Box>
              )}

              <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
                <Typography variant="subtitle2" sx={{ color: 'text.primary', lineHeight: 1 }}>
                  {user?.username || 'User'}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {role}
                </Typography>
              </Box>
              <Tooltip title="Account settings">
                <IconButton sx={{ bgcolor: 'primary.light', color: 'primary.main' }}>
                  <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}>
                    {user?.username?.charAt(0).toUpperCase() || 'U'}
                  </Avatar>
                </IconButton>
              </Tooltip>
            </Box>
          </Toolbar>
        </AppBar>
        
        <Box sx={{ animation: 'fadeIn 0.5s ease' }}>
          {children}
        </Box>
      </Box>

      {/* Real-time Notification Banner */}
      <Snackbar
        open={notification.open}
        autoHideDuration={8000}
        onClose={() => setNotification({ ...notification, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert 
          onClose={() => setNotification({ ...notification, open: false })} 
          severity={notification.severity} 
          sx={{ width: '100%', borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
        >
          {notification.message}
        </Alert>
      </Snackbar>

      {/* Global Chatbot Widget */}
      <Chatbot />

      {/* Basic Global Animation */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </Box>
  );
};

export default Layout;