import React, { useState } from 'react';
import { 
  Box, Card, CardContent, Typography, TextField, 
  Button, Alert, CircularProgress, InputAdornment, IconButton,
  MenuItem
} from '@mui/material';
import { 
  Person as UserIcon, 
  Lock as LockIcon, 
  Visibility, 
  VisibilityOff,
  Opacity as WaterIcon,
  AssignmentInd as RoleIcon,
  Check as CheckIcon,
  Close as CloseIcon
} from '@mui/icons-material';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api';

const Register = () => {
  const [form, setForm] = useState({ username: "", password: "", role: "USER" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const password = form.password || "";
  const checks = {
    length: password.length >= 8,
    number: /\d/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    casing: /[a-z]/.test(password) && /[A-Z]/.test(password)
  };
  const isFormValid = checks.length && checks.number && checks.special && checks.casing && form.username;

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!isFormValid) {
      setError("Please ensure your password meets all requirements.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await API.post("/api/auth/register", form);
      setSuccess("Registration successful! Redirecting to email verification...");
      setTimeout(() => {
        navigate(`/verify-otp?username=${encodeURIComponent(form.username)}`);
      }, 2000);
    } catch (err) {
      if (!err.response) {
        setError("Connection failed. Please check if the backend is running.");
      } else {
        setError(err.response.data || "Registration failed");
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
      py: 4
    }}>
      <Card sx={{ maxWidth: 450, width: '90%', borderRadius: 5, boxShadow: '0 20px 40px rgba(0,0,0,0.1)' }}>
        <CardContent sx={{ p: 5 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Box sx={{ 
              display: 'inline-flex', 
              p: 2, 
              bgcolor: 'secondary.main', 
              borderRadius: '50%', 
              color: '#fff', 
              mb: 2 
            }}>
              <WaterIcon sx={{ fontSize: 40 }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
              Create Account
            </Typography>
            <Typography color="textSecondary">
              Join the Smart Water System
            </Typography>
          </Box>

          {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}
          {success && <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>{success}</Alert>}

          <form onSubmit={handleRegister}>
            <TextField
              fullWidth
              label="Username / Email"
              name="username"
              variant="outlined"
              margin="normal"
              value={form.username}
              onChange={handleChange}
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
              name="password"
              type={showPassword ? 'text' : 'password'}
              variant="outlined"
              margin="normal"
              value={form.password}
              onChange={handleChange}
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
              sx={{'& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            />

            {/* PASSWORD POLICY CHECKLIST */}
            <Box sx={{ mt: 1, mb: 2, pl: 1, pr: 1 }}>
              <Typography variant="caption" color="textSecondary" display="block" sx={{ mb: 0.75, fontWeight: 600 }}>
                Password Requirements:
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {checks.length ? <CheckIcon sx={{ color: 'success.main', fontSize: 16 }} /> : <CloseIcon sx={{ color: 'error.light', fontSize: 16 }} />}
                  <Typography variant="caption" sx={{ color: checks.length ? "success.main" : "text.secondary" }}>
                    8+ characters
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {checks.number ? <CheckIcon sx={{ color: 'success.main', fontSize: 16 }} /> : <CloseIcon sx={{ color: 'error.light', fontSize: 16 }} />}
                  <Typography variant="caption" sx={{ color: checks.number ? "success.main" : "text.secondary" }}>
                    At least 1 number
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {checks.special ? <CheckIcon sx={{ color: 'success.main', fontSize: 16 }} /> : <CloseIcon sx={{ color: 'error.light', fontSize: 16 }} />}
                  <Typography variant="caption" sx={{ color: checks.special ? "success.main" : "text.secondary" }}>
                    1 special character
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {checks.casing ? <CheckIcon sx={{ color: 'success.main', fontSize: 16 }} /> : <CloseIcon sx={{ color: 'error.light', fontSize: 16 }} />}
                  <Typography variant="caption" sx={{ color: checks.casing ? "success.main" : "text.secondary" }}>
                    Upper & lower case
                  </Typography>
                </Box>
              </Box>
            </Box>

            <TextField
              fullWidth
              select
              label="Role"
              name="role"
              value={form.role}
              onChange={handleChange}
              variant="outlined"
              margin="normal"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <RoleIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
            >
              <MenuItem value="USER">User</MenuItem>
            </TextField>

            <Button
              fullWidth
              type="submit"
              variant="contained"
              size="large"
              color="secondary"
              disabled={loading || !isFormValid}
              sx={{ 
                mt: 3, 
                py: 2, 
                borderRadius: 3, 
                fontWeight: 700,
                boxShadow: isFormValid ? '0 8px 16px rgba(147, 37, 166, 0.3)' : 'none'
              }}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : "Register Now"}
            </Button>
          </form>

          <Box sx={{ mt: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="textSecondary">
              Already have an account?{' '}
              <Link to="/login" style={{ textDecoration: 'none', color: '#1a73e8', fontWeight: 600 }}>
                Sign In
              </Link>
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default Register;
