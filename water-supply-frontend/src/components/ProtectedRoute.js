import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import authService from '../services/authService';
import API from '../api';
import { CircularProgress, Box } from '@mui/material';

const ProtectedRoute = ({ children, adminOnly }) => {
  const isLoggedIn = authService.isLoggedIn();
  const user = authService.getUser();
  const location = useLocation();
  
  const [checking, setChecking] = useState(isLoggedIn);
  const [hasProfile, setHasProfile] = useState(user ? user.hasProfile : null);

  useEffect(() => {
    if (!isLoggedIn) {
      setChecking(false);
      return;
    }

    // Dynamic verification on mount or route transition
    API.get('/api/auth/me')
      .then(res => {
        const u = authService.getUser();
        const updatedUser = { ...u, hasProfile: res.data.hasProfile };
        authService.saveLogin(authService.getToken(), updatedUser);
        setHasProfile(res.data.hasProfile);
      })
      .catch(err => {
        console.error("Dynamic onboarding check failed:", err);
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          authService.logout();
        }
      })
      .finally(() => {
        setChecking(false);
      });
  }, [isLoggedIn, location.pathname]);

  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (checking) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const isAdmin = user?.role === 'ROLE_ADMIN';

  // Force profile completion if consumer record is missing
  if (!isAdmin && hasProfile === false) {
    if (location.pathname !== '/complete-profile') {
      return <Navigate to="/complete-profile" replace />;
    }
  }

  // Prevent users with profiles or admins from reaching complete-profile page
  if (location.pathname === '/complete-profile') {
    if (isAdmin || hasProfile === true) {
      return <Navigate to={isAdmin ? "/dashboard" : "/consumers"} replace />;
    }
  }

  if (adminOnly && !isAdmin) {
    return <Navigate to="/consumers" replace />;
  }

  return children;
};

export default ProtectedRoute;
