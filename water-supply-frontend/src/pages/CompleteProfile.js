import React, { useState, useEffect } from 'react';
import { 
  Box, Card, CardContent, Typography, TextField, 
  Button, Alert, CircularProgress, InputAdornment, 
  Grid, CardActionArea, LinearProgress
} from '@mui/material';
import { 
  Opacity as WaterIcon,
  LocationOn as LocationIcon,
  CheckCircle as SelectedIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import API from '../api';
import authService from '../services/authService';

const CompleteProfile = () => {
  const [zones, setZones] = useState([]);
  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [initialUsage, setInitialUsage] = useState("100");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [zonesLoading, setZonesLoading] = useState(true);
  const navigate = useNavigate();

  // ✅ Auto redirect if already has profile
  useEffect(() => {
    if (!authService.isLoggedIn()) {
      navigate("/login");
      return;
    }
    // If they are an admin or their token claims/localstorage says they have profile, skip
    // We will verify later with GET /api/auth/me during app guard
  }, [navigate]);

  // ✅ Fetch active zones on mount
  useEffect(() => {
    const fetchZones = async () => {
      try {
        setZonesLoading(true);
        // By default, our updated GET /api/zones returns only active zones for USER role
        const res = await API.get('/api/zones?status=ACTIVE');
        setZones(res.data);
        if (res.data.length > 0) {
          setSelectedZoneId(res.data[0].id); // Autoselect first active zone
        }
      } catch (err) {
        console.error("Error loading zones:", err);
        setError("Failed to load supply zones. Please check connection.");
      } finally {
        setZonesLoading(false);
      }
    };
    fetchZones();
  }, []);

  const handleZoneSelect = (id) => {
    setSelectedZoneId(id);
  };

  const handleCompleteProfile = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedZoneId) {
      setError("Please select a supply zone.");
      return;
    }

    if (!address.trim()) {
      setError("Please enter your address.");
      return;
    }

    const usageVal = parseFloat(initialUsage);
    if (isNaN(usageVal) || usageVal <= 0) {
      setError("Initial water usage must be greater than 0");
      return;
    }

    if (usageVal > 10000) {
      setError("Initial water usage cannot exceed 10000 liters");
      return;
    }

    setLoading(true);

    try {
      const res = await API.post("/api/consumers/complete-profile", {
        zoneId: selectedZoneId,
        initialUsageLiters: usageVal,
        address: address.trim()
      });

      // Save the new JWT and user session with completed profile Claim
      const { token, role, username } = res.data;
      authService.saveLogin(token, { username, role });

      // Redirect user to their dashboard page (/consumers)
      navigate("/consumers");
    } catch (err) {
      if (err.response && err.response.data) {
        setError(err.response.data || "Failed to complete profile.");
      } else {
        setError("Network error. Failed to save profile setup.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #e8f0fe 0%, #ffffff 100%)',
      py: 6,
      px: 2
    }}>
      <Card sx={{ maxWidth: 650, width: '100%', borderRadius: 5, boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
        <CardContent sx={{ p: { xs: 3, md: 5 } }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Box sx={{ 
              display: 'inline-flex', 
              p: 2, 
              bgcolor: 'primary.main', 
              borderRadius: '50%', 
              color: '#fff', 
              mb: 2 
            }}>
              <WaterIcon sx={{ fontSize: 40 }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
              Complete Your Profile
            </Typography>
            <Typography color="textSecondary" sx={{ mt: 1 }}>
              Configure your supply zone and initial water meter usage
            </Typography>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

          <form onSubmit={handleCompleteProfile}>
            {/* ZONE SELECTION GRID */}
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2, color: 'text.primary' }}>
              Select a Water Supply Zone:
            </Typography>

            {zonesLoading ? (
              <Box sx={{ textAlign: 'center', my: 4 }}>
                <CircularProgress size={30} />
                <Typography color="textSecondary" variant="body2" sx={{ mt: 1 }}>Loading active zones...</Typography>
              </Box>
            ) : zones.length === 0 ? (
              <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
                No active water zones found. Please contact the administrator.
              </Alert>
            ) : (
              <Grid container spacing={2} sx={{ mb: 4 }}>
                {zones.map((zone) => {
                  const isSelected = selectedZoneId === zone.id;
                  return (
                    <Grid item xs={12} sm={6} key={zone.id}>
                      <Card 
                        variant="outlined" 
                        sx={{ 
                          borderRadius: 3,
                          position: 'relative',
                          border: isSelected ? '2px solid #1a73e8' : '1px solid rgba(0,0,0,0.12)',
                          boxShadow: isSelected ? '0 8px 16px rgba(26, 115, 232, 0.12)' : 'none',
                          transition: 'all 0.2s',
                          '&:hover': {
                            boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                            borderColor: isSelected ? '#1a73e8' : 'rgba(0,0,0,0.24)'
                          }
                        }}
                      >
                        <CardActionArea onClick={() => handleZoneSelect(zone.id)} sx={{ p: 2 }}>
                          <Box sx={{ pr: 3 }}>
                            <Typography variant="h6" sx={{ fontWeight: 700, fontSize: '1rem', mb: 0.5 }}>
                              {zone.name}
                            </Typography>
                            <Typography variant="body2" color="textSecondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1.5 }}>
                              <LocationIcon fontSize="small" sx={{ fontSize: '0.9rem' }} /> {zone.location}
                            </Typography>
                            <Box sx={{ mt: 1 }}>
                              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                <Typography variant="caption" color="textSecondary">Water Level</Typography>
                                <Typography variant="caption" sx={{ fontWeight: 700 }}>{zone.waterLevel}%</Typography>
                              </Box>
                              <LinearProgress 
                                variant="determinate" 
                                value={zone.waterLevel} 
                                sx={{ height: 6, borderRadius: 3 }}
                              />
                            </Box>
                          </Box>
                          {isSelected && (
                            <SelectedIcon 
                              color="primary" 
                              sx={{ 
                                position: 'absolute', 
                                top: 12, 
                                right: 12,
                                fontSize: '1.25rem'
                              }} 
                            />
                          )}
                        </CardActionArea>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            )}

            {/* ADDRESS INPUT */}
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: 'text.primary' }}>
              Delivery/Supply Address:
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Enter the full physical address where the water supply is installed
            </Typography>

            <TextField
              fullWidth
              label="Address"
              type="text"
              variant="outlined"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              placeholder="e.g. 123 Water Street, Sector 4"
              sx={{ mb: 3, '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            {/* INITIAL USAGE INPUT */}
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: 'text.primary' }}>
              Initial Water Usage:
            </Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              Enter the starting value on your home water usage meter (liters)
            </Typography>

            <TextField
              fullWidth
              label="Water usage"
              type="number"
              variant="outlined"
              value={initialUsage}
              onChange={(e) => setInitialUsage(e.target.value)}
              required
              helperText="Must be greater than 0, maximum 10,000 Liters."
              InputProps={{
                endAdornment: <InputAdornment position="end">Liters</InputAdornment>,
                inputProps: { min: 1, max: 10000, step: "any" }
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            <Button
              fullWidth
              type="submit"
              variant="contained"
              size="large"
              disabled={loading || zones.length === 0}
              sx={{ 
                mt: 4, 
                py: 2, 
                borderRadius: 3, 
                fontWeight: 700,
                boxShadow: '0 8px 16px rgba(26, 115, 232, 0.3)'
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : "Complete Profile Setup"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
};

export default CompleteProfile;
