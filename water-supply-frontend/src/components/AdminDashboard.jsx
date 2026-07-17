import React, { useState, useEffect } from 'react';
import { 
  Grid, Card, CardContent, Typography, Box, 
  CircularProgress, useTheme, Button, Alert, Snackbar, Divider,
  FormControl, InputLabel, Select, MenuItem
} from '@mui/material';
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Cell 
} from 'recharts';
import {
  Opacity as WaterIcon,
  Warning as LeakIcon,
  People as ConsumerIcon,
  Build as ToolIcon,
  AttachMoney as MoneyIcon,
  SettingsSuggest as ScanIcon
} from '@mui/icons-material';
import API from '../api';
import Layout from './Layout';
import PredictionDashboard from './PredictionDashboard';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const StatCard = ({ title, value, icon, color }) => (
  <Card sx={{ height: '100%', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', borderRadius: 3 }}>
    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <Box sx={{ 
        p: 1.5, 
        borderRadius: 2, 
        bgcolor: `${color}.light`, 
        color: `${color}.main`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        {icon}
      </Box>
      <Box>
        <Typography color="textSecondary" variant="overline" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {value}
        </Typography>
      </Box>
    </CardContent>
  </Card>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [zones, setZones] = useState([]);
  const [consumers, setConsumers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [toast, setToast] = useState({ open: false, message: "", severity: "info" });
  const theme = useTheme();

  // Simulation states
  const [simConsumer, setSimConsumer] = useState("");
  const [simAmount, setSimAmount] = useState(100);
  const [simZone, setSimZone] = useState("");
  const [simLoading, setSimLoading] = useState(false);

  const loadData = () => {
    Promise.all([
      API.get('/api/dashboard'),
      API.get('/api/zones'),
      API.get('/api/consumers'),
    ])
      .then(([dashRes, zonesRes, consumersRes]) => {
        setStats(dashRes.data);
        setZones(zonesRes.data || []);
        setConsumers(consumersRes.data || []);
        setLoading(false);
      })
      .catch(err => {
        console.error("Dashboard error:", err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDetectScan = async () => {
    try {
      setScanning(true);
      const res = await API.post('/api/leakages/detect');
      const count = res.data.leakagesDetected || 0;
      setToast({
        open: true,
        message: count > 0 
          ? `Leakage scan complete. Flagged ${count} new potential leakage(s) in active zones!`
          : `Leakage scan complete. No new discrepancies found. All supply levels are stable.`,
        severity: count > 0 ? "warning" : "success"
      });
      loadData();
    } catch (err) {
      setToast({
        open: true,
        message: "Failed to complete simulated leakage scan",
        severity: "error"
      });
    } finally {
      setScanning(false);
    }
  };

  const handleSimulateUsage = async () => {
    setSimLoading(true);
    try {
      await API.post(`/api/usage/record?consumerId=${simConsumer}&amount=${simAmount}`);
      setToast({
        open: true,
        message: `Successfully logged +${simAmount}L usage for consumer!`,
        severity: "success"
      });
      loadData();
    } catch (err) {
      setToast({ open: true, message: "Failed to record usage", severity: "error" });
    } finally {
      setSimLoading(false);
    }
  };

  const handleSimulateZoneLevel = async (level) => {
    setSimLoading(true);
    try {
      const zoneObj = zones.find(z => z.id === simZone);
      if (!zoneObj) return;

      const updatedZone = {
        ...zoneObj,
        waterLevel: level,
        status: "ACTIVE"
      };

      await API.put(`/api/zones/${simZone}`, updatedZone);
      setToast({
        open: true,
        message: `Successfully set ${zoneObj.name} water level to ${level}%!`,
        severity: "success"
      });
      loadData();
    } catch (err) {
      setToast({ open: true, message: "Failed to update zone water level", severity: "error" });
    } finally {
      setSimLoading(false);
    }
  };

  if (loading || !stats) return (
    <Layout>
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    </Layout>
  );

  return (
    <Layout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>Supply Operations Center</Typography>
          <Typography color="textSecondary" variant="subtitle2">Overview of water levels, leakages, and consumption trends</Typography>
        </Box>
        <Button 
          variant="contained" 
          color="error" 
          startIcon={<ScanIcon />}
          onClick={handleDetectScan}
          disabled={scanning}
          sx={{ borderRadius: 3, fontWeight: 700 }}
        >
          {scanning ? "Scanning System..." : "Run Leakage Scan"}
        </Button>
      </Box>

      <Grid container spacing={3}>
        {/* Summary Stats */}
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Water Zones" value={stats.zones} icon={<WaterIcon />} color="primary" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Active Leakages" value={stats.leakages} icon={<LeakIcon />} color="warning" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Consumers Registered" value={stats.consumers} icon={<ConsumerIcon />} color="success" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Maintenance Scheduled" value={stats.maintenance} icon={<ToolIcon />} color="info" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Billing Revenue" value={`₹${stats.totalRevenue.toFixed(2)}`} icon={<MoneyIcon />} color="secondary" />
        </Grid>

        {/* Operations Simulator Playground */}
        <Grid item xs={12}>
          <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.03)', border: '1px dashed', borderColor: 'primary.main' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
              <Box sx={{ p: 1, borderRadius: 2, bgcolor: 'primary.light', color: 'primary.main', display: 'flex' }}>
                <ScanIcon />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Interactive System Simulator Playground</Typography>
                <Typography variant="caption" color="text.secondary">Use these tools to simulate water consumption and trigger leakage/refill scenarios</Typography>
              </Box>
            </Box>
            
            <Grid container spacing={3}>
              {/* Simulate Usage */}
              <Grid item xs={12} md={6}>
                <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, height: '100%' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>🚰 Record Water Consumption</Typography>
                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                    <FormControl size="small" sx={{ minWidth: 200, flexGrow: 1 }}>
                      <InputLabel>Select Consumer</InputLabel>
                      <Select
                        value={simConsumer}
                        label="Select Consumer"
                        onChange={(e) => setSimConsumer(e.target.value)}
                      >
                        {consumers.map(c => (
                          <MenuItem key={c.id} value={c.id}>{c.name} (ID #{c.id})</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                      <InputLabel>Amount</InputLabel>
                      <Select
                        value={simAmount}
                        label="Amount"
                        onChange={(e) => setSimAmount(e.target.value)}
                      >
                        <MenuItem value={50}>50 L</MenuItem>
                        <MenuItem value={100}>100 L</MenuItem>
                        <MenuItem value={250}>250 L</MenuItem>
                        <MenuItem value={500}>500 L</MenuItem>
                      </Select>
                    </FormControl>
                    <Button 
                      variant="contained" 
                      color="success" 
                      onClick={handleSimulateUsage}
                      disabled={!simConsumer || simLoading}
                      sx={{ borderRadius: 2 }}
                    >
                      Record
                    </Button>
                  </Box>
                </Box>
              </Grid>

              {/* Simulate Leakage / Refill */}
              <Grid item xs={12} md={6}>
                <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, height: '100%' }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2 }}>⚠️ Modify Zone Water Levels (Test Leakage/Refill)</Typography>
                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                    <FormControl size="small" sx={{ minWidth: 200, flexGrow: 1 }}>
                      <InputLabel>Select Zone</InputLabel>
                      <Select
                        value={simZone}
                        label="Select Zone"
                        onChange={(e) => setSimZone(e.target.value)}
                      >
                        {zones.map(z => (
                          <MenuItem key={z.id} value={z.id}>{z.name} ({z.location})</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <Button 
                      variant="contained" 
                      color="warning" 
                      onClick={() => handleSimulateZoneLevel(45.0)}
                      disabled={!simZone || simLoading}
                      sx={{ borderRadius: 2, fontWeight: 600 }}
                    >
                      Deplete (45%)
                    </Button>
                    <Button 
                      variant="outlined" 
                      color="primary" 
                      onClick={() => handleSimulateZoneLevel(95.0)}
                      disabled={!simZone || simLoading}
                      sx={{ borderRadius: 2, fontWeight: 600 }}
                    >
                      Refill (95%)
                    </Button>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </Card>
        </Grid>

        {/* Leakages Trend - Line Chart */}
        <Grid item xs={12} md={8}>
          <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>Leakages Log Trend (Last 7 Days)</Typography>
            <Box sx={{ height: 300, mt: 2 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.leakagesTrend}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="count" stroke={theme.palette.primary.main} strokeWidth={3} dot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>

        {/* User Role Distribution - Pie Chart */}
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>System Role Distribution</Typography>
            <Box sx={{ height: 300, mt: 2 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.userRoleDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stats.userRoleDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>

        {/* Zone Water Level - Bar Chart */}
        <Grid item xs={12}>
          <Card sx={{ p: 3, borderRadius: 3, boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
            <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>Real-time Zone Water Levels</Typography>
            <Box sx={{ height: 300, mt: 2 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.zoneWaterLevels}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="level" fill={theme.palette.secondary.main} radius={[4, 4, 0, 0]} barSize={50} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Card>
        </Grid>

        {/* AI Prediction Dashboard */}
        <Grid item xs={12}>
          <Divider sx={{ my: 2 }} />
          <PredictionDashboard zones={zones} />
        </Grid>
      </Grid>

      <Snackbar 
        open={toast.open} 
        autoHideDuration={6000} 
        onClose={() => setToast({ ...toast, open: false })}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={() => setToast({ ...toast, open: false })} severity={toast.severity} sx={{ width: '100%', borderRadius: 2 }}>
          {toast.message}
        </Alert>
      </Snackbar>
    </Layout>
  );
};

export default AdminDashboard;