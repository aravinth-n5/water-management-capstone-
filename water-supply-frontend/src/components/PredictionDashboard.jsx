import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Grid, CircularProgress,
  Chip, Alert, Select, MenuItem, FormControl, InputLabel,
  Button, Skeleton, Avatar, Tooltip
} from '@mui/material';
import {
  BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip as RechartTooltip,
  Legend, ResponsiveContainer, ReferenceLine
} from 'recharts';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  TrendingFlat as TrendingFlatIcon,
  Warning as WarningIcon,
  AutoGraph as AutoGraphIcon,
  Refresh as RefreshIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import API from '../api';

// ─── Custom Tooltip for charts ────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <Box
        sx={{
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          p: 1.5,
          boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
        }}
      >
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, mb: 0.5, display: 'block' }}>
          {label}
        </Typography>
        {payload.map((entry) => (
          <Box key={entry.dataKey} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: entry.color }} />
            <Typography variant="caption">
              <strong>{entry.name}:</strong>{' '}
              {entry.value != null ? `${Number(entry.value).toFixed(1)} L` : 'N/A'}
            </Typography>
          </Box>
        ))}
      </Box>
    );
  }
  return null;
};

// ─── Insight Card ─────────────────────────────────────────────────────────────
const InsightCard = ({ insight, anomaly, trend }) => {
  const trendIcon = {
    INCREASING: <TrendingUpIcon />,
    DECREASING: <TrendingDownIcon />,
    STABLE: <TrendingFlatIcon />,
  }[trend] || <TrendingFlatIcon />;

  const trendColor = {
    INCREASING: 'warning',
    DECREASING: 'info',
    STABLE: 'success',
  }[trend] || 'default';

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 3,
        background: anomaly
          ? 'linear-gradient(135deg, #FFF3CD, #FFEEBA)'
          : 'linear-gradient(135deg, #E8F5E9, #C8E6C9)',
        border: '1px solid',
        borderColor: anomaly ? 'warning.light' : 'success.light',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
      }}
    >
      <Avatar
        sx={{
          bgcolor: anomaly ? 'warning.main' : 'success.main',
          width: 36,
          height: 36,
        }}
      >
        {anomaly ? <WarningIcon sx={{ fontSize: 18 }} /> : <CheckCircleIcon sx={{ fontSize: 18 }} />}
      </Avatar>
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
          AI Insight
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {insight}
        </Typography>
      </Box>
      <Chip
        icon={trendIcon}
        label={trend || 'STABLE'}
        color={trendColor}
        size="small"
        variant="outlined"
      />
    </Box>
  );
};

// ─── Prediction Card ──────────────────────────────────────────────────────────
const PredictionDayCard = ({ pred }) => {
  const date = new Date(pred.predictionDate);
  const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
  const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <Box
      sx={{
        textAlign: 'center',
        p: 1.5,
        borderRadius: 2,
        bgcolor: pred.anomaly ? 'warning.50' : 'grey.50',
        border: '1px solid',
        borderColor: pred.anomaly ? 'warning.light' : 'divider',
        position: 'relative',
      }}
    >
      {pred.anomaly && (
        <Tooltip title="Anomaly detected — unusually high demand">
          <WarningIcon
            color="warning"
            sx={{ fontSize: 14, position: 'absolute', top: 6, right: 6 }}
          />
        </Tooltip>
      )}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700 }}>
        {dayName}
      </Typography>
      <Typography variant="caption" color="text.disabled" sx={{ display: 'block', fontSize: 10 }}>
        {dateStr}
      </Typography>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, mt: 0.5, color: 'primary.main' }}>
        {Number(pred.predictedUsage).toFixed(0)}L
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10 }}>
        Baseline: {Number(pred.averageBaseline).toFixed(0)}L
      </Typography>
    </Box>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const PredictionDashboard = ({ zones }) => {
  const [selectedZone, setSelectedZone] = useState('');
  const [predData, setPredData] = useState(null);
  const [allZonesSummary, setAllZonesSummary] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Load all-zones summary on mount
  useEffect(() => {
    loadAllZones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load specific zone when selected
  useEffect(() => {
    if (selectedZone) {
      loadZonePrediction(selectedZone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedZone]);

  useEffect(() => {
    if (zones && zones.length > 0 && !selectedZone) {
      setSelectedZone(zones[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zones]);

  const loadAllZones = async () => {
    try {
      const res = await API.get('/api/predictions/all');
      setAllZonesSummary(res.data);
    } catch (e) {
      // Silently fail — not critical
    }
  };

  const loadZonePrediction = async (zoneId, forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      if (forceRefresh) {
        await API.post(`/api/predictions/zone/${zoneId}/refresh`);
      }
      const res = await API.get(`/api/predictions/zone/${zoneId}`);
      setPredData(res.data);
    } catch (err) {
      setError('Failed to load predictions. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    if (selectedZone) loadZonePrediction(selectedZone, true);
  };

  // Build combined chart: last 7 actual + next 7 predicted
  const chartData = predData?.chartData || [];

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const processedChart = chartData.map((pt) => ({
    ...pt,
    dateLabel: formatDate(pt.date),
    actual: pt.actual != null ? Number(pt.actual) : null,
    predicted: pt.predicted != null ? Number(pt.predicted) : null,
  }));

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
            <AutoGraphIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              Smart Analytics — Water Prediction
            </Typography>
            <Typography variant="caption" color="text.secondary">
              AI-powered forecasts based on historical consumption data
            </Typography>
          </Box>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Select Zone</InputLabel>
            <Select
              value={selectedZone}
              label="Select Zone"
              onChange={(e) => setSelectedZone(e.target.value)}
            >
              {(zones || []).map((z) => (
                <MenuItem key={z.id} value={z.id}>
                  {z.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Tooltip title="Refresh predictions">
            <span>
              <Button
                variant="outlined"
                size="small"
                startIcon={refreshing ? <CircularProgress size={14} /> : <RefreshIcon />}
                onClick={handleRefresh}
                disabled={!selectedZone || refreshing}
                sx={{ borderRadius: 2, textTransform: 'none' }}
              >
                {refreshing ? 'Refreshing…' : 'Refresh'}
              </Button>
            </span>
          </Tooltip>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {/* AI Insight */}
      {predData?.insight && !loading && (
        <Box sx={{ mb: 3 }}>
          <InsightCard
            insight={predData.insight}
            anomaly={predData.anomaly}
            trend={predData.trend}
          />
        </Box>
      )}

      {/* Main Chart */}
      <Card sx={{ borderRadius: 3, mb: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Actual vs Predicted Usage (14-Day View)
            </Typography>
            <Tooltip title="Solid line = actual usage; dashed line = AI prediction">
              <InfoIcon fontSize="small" color="disabled" />
            </Tooltip>
          </Box>
          {loading ? (
            <Skeleton variant="rounded" height={300} animation="wave" />
          ) : (
            <Box sx={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={processedChart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2196F3" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2196F3" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="predictGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF9800" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#FF9800" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis
                    dataKey="dateLabel"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}L`}
                  />
                  <RechartTooltip content={<CustomTooltip />} />
                  <Legend
                    formatter={(value) =>
                      value === 'actual' ? 'Actual Usage' : 'AI Prediction'
                    }
                  />
                  {/* Grey reference line separating past from future */}
                  <ReferenceLine
                    x={processedChart.find((p) => p.actual === null && p.predicted !== null)?.dateLabel}
                    stroke="#bdbdbd"
                    strokeDasharray="4 3"
                    label={{ value: 'Today', position: 'top', fontSize: 10, fill: '#9e9e9e' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="actual"
                    name="actual"
                    stroke="#2196F3"
                    strokeWidth={2.5}
                    fill="url(#actualGrad)"
                    dot={{ r: 4, fill: '#2196F3', strokeWidth: 0 }}
                    connectNulls={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="predicted"
                    name="predicted"
                    stroke="#FF9800"
                    strokeWidth={2.5}
                    strokeDasharray="6 3"
                    fill="url(#predictGrad)"
                    dot={{ r: 4, fill: '#FF9800', strokeWidth: 0 }}
                    connectNulls={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* 7-Day Prediction Summary Cards */}
      {predData?.predictions && !loading && (
        <Card sx={{ borderRadius: 3, mb: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              📅 7-Day Forecast Breakdown
            </Typography>
            <Grid container spacing={1.5}>
              {predData.predictions.slice(0, 7).map((pred) => (
                <Grid item xs={6} sm={4} md={12 / 7} key={pred.id || pred.predictionDate}>
                  <PredictionDayCard pred={pred} />
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* All Zones Bar Chart Summary */}
      {allZonesSummary.length > 0 && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
              🌍 All-Zone Next-Day Predictions
            </Typography>
            <Box sx={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={allZonesSummary.map((z) => ({
                    zone: z.zoneName || `Zone ${z.zoneId}`,
                    tomorrow: z.predictions?.[0]?.predictedUsage ?? 0,
                    baseline: z.predictions?.[0]?.averageBaseline ?? 0,
                    anomaly: z.predictions?.[0]?.anomaly ?? false,
                  }))}
                  margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="zone" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}L`} />
                  <RechartTooltip
                    formatter={(value, name) => [`${Number(value).toFixed(1)} L`, name]}
                  />
                  <Legend />
                  <Bar dataKey="baseline" name="7-Day Average" fill="#B0BEC5" radius={[4, 4, 0, 0]} barSize={24} />
                  <Bar dataKey="tomorrow" name="Predicted Tomorrow" fill="#2196F3" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default PredictionDashboard;
