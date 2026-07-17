import React, { useState, useEffect } from 'react';
import { 
  Grid, Card, CardContent, Typography, Box, 
  Divider, List, ListItem, ListItemText, Chip,
  LinearProgress, Container, Paper, Alert
} from '@mui/material';
import {
  AccountCircle as UserIcon,
  Timeline as UsageIcon,
  Payment as BalanceIcon,
  Opacity as WaterIcon,
  ReportProblem as LeakIcon,
  Receipt as BillIcon,
  Timeline as HistoryIcon
} from '@mui/icons-material';
import API from '../api';
import Layout from './Layout';

const UserDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [zones, setZones] = useState([]);
  const [leakages, setLeakages] = useState([]);
  const [bills, setBills] = useState([]);
  const [usageHistory, setUsageHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bannerNotif, setBannerNotif] = useState(null);

  const fetchBannerNotification = async () => {
    try {
      const res = await API.get('/api/notifications');
      const found = res.data.find(n => !n.isRead && n.type === 'MAINTENANCE');
      setBannerNotif(found || null);
    } catch (err) {
      console.warn("Error fetching banner notification", err);
    }
  };

  const handleDismissBanner = async () => {
    if (bannerNotif) {
      try {
        await API.patch(`/api/notifications/${bannerNotif.id}/read`);
        setBannerNotif(null);
        window.dispatchEvent(new Event('notification-read'));
      } catch (err) {
        console.warn("Error dismissing banner notification", err);
      }
    }
  };

  useEffect(() => {
    const handleReadEvent = () => {
      fetchBannerNotification();
    };

    window.addEventListener('notification-read', handleReadEvent);
    return () => {
      window.removeEventListener('notification-read', handleReadEvent);
    };
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const profRes = await API.get('/api/consumers/me');
        setProfile(profRes.data);

        const requests = [
          API.get('/api/zones'),
          API.get('/api/leakages'),
        ];
        
        if (profRes.data) {
          requests.push(API.get(`/api/bills/consumer/${profRes.data.id}`));
          requests.push(API.get(`/api/usage/consumer/${profRes.data.id}`));
        }

        const [zonesRes, leaksRes, billsRes, usageRes] = await Promise.all(requests);
        
        setZones(zonesRes.data);
        setLeakages(leaksRes.data);
        if (billsRes) setBills(billsRes.data);
        if (usageRes) setUsageHistory(usageRes.data);

      } catch (err) {
        console.error("User Dashboard Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    fetchBannerNotification();
  }, []);

  if (loading) return <Layout><Box sx={{ p: 5, textAlign: 'center' }}><LinearProgress /></Box></Layout>;

  return (
    <Layout>
      <Container maxWidth="lg">
        {bannerNotif && (
          <Alert 
            severity={
              bannerNotif.title === "Maintenance Completed" || 
              (bannerNotif.message && bannerNotif.message.toLowerCase().includes("complete"))
                ? "success" 
                : "warning"
            }
            onClose={handleDismissBanner}
            sx={{ mb: 4, borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', fontWeight: 500 }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
              {bannerNotif.title}
            </Typography>
            {bannerNotif.message}
          </Alert>
        )}
        <Grid container spacing={4}>
          
          {/* Profile & Usage Card */}
          <Grid item xs={12} md={4}>
            <Card sx={{ height: '100%', borderRadius: 4, bgcolor: 'primary.dark', color: '#fff' }}>
              <CardContent sx={{ p: 4, textAlign: 'center' }}>
                <UserIcon sx={{ fontSize: 80, mb: 2, color: 'primary.light' }} />
                <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
                  {profile?.name || 'Guest User'}
                </Typography>
                <Typography variant="body2" sx={{ opacity: 0.8, mb: 4 }}>
                  {profile?.address || 'No address provided'}
                </Typography>
                
                <Divider sx={{ bgcolor: 'rgba(255,255,255,0.1)', mb: 4 }} />
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
                  <Box sx={{ textAlign: 'left' }}>
                    <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <UsageIcon fontSize="small" /> CURRENT USAGE
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                      {profile?.currentUsage || 0} <small>Ltr</small>
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography variant="caption" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'flex-end' }}>
                      <BalanceIcon fontSize="small" /> BALANCE
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>
                      ₹{profile?.balance || 0}
                    </Typography>
                  </Box>
                </Box>
                
                <Box sx={{ p: 2, bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 2 }}>
                  <Typography variant="caption" sx={{ display: 'block', mb: 1 }}>USAGE LIMIT (1000L)</Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={Math.min((profile?.currentUsage / 10) || 0, 100)} 
                    sx={{ height: 10, borderRadius: 5, bgcolor: 'rgba(255,255,255,0.1)', '& .MuiLinearProgress-bar': { bgcolor: 'secondary.main' } }} 
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Zones List (Read-only) */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, borderRadius: 4, mb: 4 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <WaterIcon color="primary" /> Water Zones Status
              </Typography>
              <List>
                {zones.map((zone, index) => (
                  <React.Fragment key={zone.id}>
                    <ListItem sx={{ py: 2 }}>
                      <ListItemText 
                        primary={zone.name} 
                        secondary={zone.location} 
                        primaryTypographyProps={{ fontWeight: 600 }}
                      />
                      <Box sx={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 3 }}>
                        <Box>
                          <Typography variant="caption" color="textSecondary">WATER LEVEL</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{zone.waterLevel}%</Typography>
                        </Box>
                        <Chip 
                          label={zone.status} 
                          color={zone.status === 'ACTIVE' ? 'success' : 'warning'} 
                          size="small" 
                          variant="outlined"
                        />
                      </Box>
                    </ListItem>
                    {index < zones.length - 1 && <Divider />}
                  </React.Fragment>
                ))}
              </List>
            </Paper>

            {/* Activity History */}
            <Paper sx={{ p: 3, borderRadius: 4, mb: 4 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <HistoryIcon color="primary" /> Consumption History
              </Typography>
              {usageHistory.length === 0 ? (
                <Typography color="textSecondary" sx={{ fontStyle: 'italic', p: 2 }}>No activity recorded.</Typography>
              ) : (
                <List>
                  {usageHistory.slice(0, 5).map((reading, index) => (
                    <React.Fragment key={reading.id}>
                      <ListItem>
                        <ListItemText 
                          primary={`Added +${reading.amountAdded}L`} 
                          secondary={new Date(reading.readingDate).toLocaleString()} 
                        />
                        <Typography variant="body2" color="text.secondary">
                          Total: {reading.totalAfter}L
                        </Typography>
                      </ListItem>
                      {index < usageHistory.length - 1 && index < 4 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </Paper>

            {/* Leakages List (Read-only) */}
            <Paper sx={{ p: 3, borderRadius: 4, mb: 4 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <LeakIcon color="error" /> Active Leakages
              </Typography>
              {leakages.length === 0 ? (
                <Typography color="textSecondary" sx={{ fontStyle: 'italic', p: 2 }}>No active leakages reported.</Typography>
              ) : (
                <List>
                  {leakages.map((leak, index) => (
                    <React.Fragment key={leak.id}>
                      <ListItem>
                        <ListItemText 
                          primary={leak.description} 
                          secondary={`Severity: ${leak.severity}`} 
                        />
                        <Chip label={leak.status} color="error" size="small" />
                      </ListItem>
                      {index < leakages.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </Paper>

            {/* Bills List (Read-only) */}
            <Paper sx={{ p: 3, borderRadius: 4 }}>
              <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <BillIcon color="success" /> Recent Bills
              </Typography>
              {bills.length === 0 ? (
                <Typography color="textSecondary" sx={{ fontStyle: 'italic', p: 2 }}>No bills found.</Typography>
              ) : (
                <List>
                  {bills.map((bill, index) => (
                    <React.Fragment key={bill.id}>
                      <ListItem>
                        <ListItemText 
                          primary={`Bill #${bill.id} - ${bill.billingDate}`} 
                          secondary={`Due Date: ${bill.dueDate}`} 
                        />
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography variant="body1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                            ₹{bill.amount}
                          </Typography>
                          <Chip 
                            label={bill.status} 
                            color={bill.status === 'PAID' ? 'success' : 'error'} 
                            size="small" 
                            sx={{ mt: 0.5 }}
                          />
                        </Box>
                      </ListItem>
                      {index < bills.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              )}
            </Paper>
          </Grid>

        </Grid>
      </Container>
    </Layout>
  );
};

export default UserDashboard;