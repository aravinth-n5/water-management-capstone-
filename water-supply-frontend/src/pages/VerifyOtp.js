import React, { useState, useEffect } from 'react';
import { 
  Box, Card, CardContent, Typography, TextField, 
  Button, Alert, CircularProgress, InputAdornment
} from '@mui/material';
import { 
  Email as EmailIcon,
  VpnKey as KeyIcon
} from '@mui/icons-material';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import API from '../api';
import authService from '../services/authService';

const VerifyOtp = () => {
  const [searchParams] = useSearchParams();
  const username = searchParams.get("username") || "";
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  
  const navigate = useNavigate();

  // ✅ REDIRECT IF ALREADY LOGGED IN
  useEffect(() => {
    if (authService.isLoggedIn()) {
      const user = authService.getUser();
      if (user?.role === "ROLE_ADMIN") {
        navigate("/dashboard");
      } else {
        navigate("/consumers");
      }
    }
  }, [navigate]);

  // ✅ TIMER FOR RESEND BUTTON
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otpCode.length !== 6 || isNaN(otpCode)) {
      setError("Please enter a valid 6-digit numeric verification code.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await API.post("/api/auth/verify-otp", { username, otpCode });
      setSuccess("Email verified successfully! Logging in...");
      
      const { token, role, username: userName } = res.data;
      
      // Save login info and redirect after 1.5 seconds
      setTimeout(() => {
        authService.saveLogin(token, { username: userName, role });
        if (role === "ROLE_ADMIN") {
          navigate("/dashboard");
        } else {
          navigate("/complete-profile");
        }
      }, 1500);

    } catch (err) {
      if (!err.response) {
        setError("Connection failed. Please check if the backend is running.");
      } else {
        setError(err.response.data || "Verification failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || resendLoading) return;

    setResendLoading(true);
    setError("");
    setSuccess("");

    try {
      await API.post("/api/auth/resend-otp", { username });
      setSuccess("A new verification code has been sent to your email.");
      setCountdown(60); // Start 60 seconds rate limit
    } catch (err) {
      if (!err.response) {
        setError("Connection failed. Please check if the backend is running.");
      } else {
        setError(err.response.data || "Failed to resend code");
      }
    } finally {
      setResendLoading(false);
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
              <EmailIcon sx={{ fontSize: 40 }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
              Verify Your Email
            </Typography>
            <Typography color="textSecondary" sx={{ mt: 1 }}>
              We've sent a 6-digit OTP code to <strong>{username || "your email"}</strong>.
            </Typography>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>{success}</Alert>}

          <form onSubmit={handleVerify}>
            <TextField
              fullWidth
              label="6-Digit Verification Code"
              variant="outlined"
              margin="normal"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.slice(0, 6))}
              required
              inputProps={{ 
                maxLength: 6,
                inputMode: 'numeric',
                pattern: '[0-9]*',
                style: { textAlign: 'center', fontSize: '24px', letterSpacing: '8px', fontWeight: 'bold' }
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <KeyIcon color="action" />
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
              disabled={loading || otpCode.length !== 6 || isNaN(otpCode)}
              sx={{ 
                mt: 3, 
                py: 2, 
                borderRadius: 3, 
                fontWeight: 700,
                boxShadow: '0 8px 16px rgba(26, 115, 232, 0.3)'
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : "Verify Code"}
            </Button>
          </form>

          <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Button 
              onClick={handleResend} 
              disabled={countdown > 0 || resendLoading}
              variant="text"
              sx={{ fontWeight: 600 }}
            >
              {resendLoading ? <CircularProgress size={16} sx={{ mr: 1 }} /> : null}
              {countdown > 0 ? `Resend Code in ${countdown}s` : "Resend Code"}
            </Button>
            
            <Typography variant="body2" color="textSecondary">
              <Link to="/login" style={{ textDecoration: 'none', color: '#1a73e8', fontWeight: 600 }}>
                Back to Sign In
              </Link>
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default VerifyOtp;
