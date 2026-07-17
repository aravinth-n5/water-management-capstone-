import React, { useState } from 'react';
import { 
  Box, Card, CardContent, Typography, TextField, 
  Button, Alert, CircularProgress, InputAdornment, IconButton
} from '@mui/material';
import { 
  Person as UserIcon, 
  Lock as LockIcon, 
  Visibility, 
  VisibilityOff,
  Opacity as WaterIcon
} from '@mui/icons-material';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api';
import authService from '../services/authService';

const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ✅ AUTO-REDIRECT IF LOGGED IN
  React.useEffect(() => {
    if (authService.isLoggedIn()) {
      const user = authService.getUser();
      if (user?.role === "ROLE_ADMIN") {
        navigate("/dashboard");
      } else if (user && user.hasProfile === false) {
        navigate("/complete-profile");
      } else {
        navigate("/consumers");
      }
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await API.post("/api/auth/login", { username, password });
      
      // Save login info
      const { token, role, username: userName, hasProfile } = res.data;
      authService.saveLogin(token, { username: userName, role, hasProfile });

      // Role-based redirection
      if (role === "ROLE_ADMIN") {
        navigate("/dashboard");
      } else if (!hasProfile) {
        navigate("/complete-profile");
      } else {
        navigate("/consumers");
      }
      
    } catch (err) {
      if (!err.response) {
        setError("Connection failed. Please check if the backend is running.");
      } else {
        if (err.response.status === 401 && err.response.data === "Email not verified") {
          setError("Your email is not verified. Redirecting to verification page...");
          setTimeout(() => {
            navigate(`/verify-otp?username=${encodeURIComponent(username)}`);
          }, 2000);
        } else {
          setError(err.response.data || "Invalid username or password");
        }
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
    }}>
      <Card sx={{ maxWidth: 450, width: '90%', borderRadius: 5, boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
        <CardContent sx={{ p: 5 }}>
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
              Welcome Back
            </Typography>
            <Typography color="textSecondary">
              Sign in to Smart Water System
            </Typography>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

          <form onSubmit={handleLogin}>
            <TextField
              fullWidth
              label="Username"
              variant="outlined"
              margin="normal"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <UserIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />
            <TextField
              fullWidth
              label="Password"
              type={showPassword ? 'text' : 'password'}
              variant="outlined"
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            <Button
              fullWidth
              type="submit"
              variant="contained"
              size="large"
              disabled={loading}
              sx={{ 
                mt: 4, 
                py: 2, 
                borderRadius: 3, 
                fontWeight: 700,
                boxShadow: '0 8px 16px rgba(26, 115, 232, 0.3)'
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : "Sign In"}
            </Button>
          </form>

          <Box sx={{ mt: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="textSecondary">
              Don't have an account?{' '}
              <Link to="/register" style={{ textDecoration: 'none', color: '#1a73e8', fontWeight: 600 }}>
                Register
              </Link>
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Login;