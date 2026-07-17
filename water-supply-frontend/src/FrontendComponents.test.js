import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import Register from './pages/Register';
import VerifyOtp from './pages/VerifyOtp';
import CompleteProfile from './pages/CompleteProfile';
import ProtectedRoute from './components/ProtectedRoute';
import PredictionDashboard from './components/PredictionDashboard';
import authService from './services/authService';
import API from './api';
import { useNavigate } from 'react-router-dom';

// Mock specific services/modules
jest.mock('./services/authService');
jest.mock('./api');

// Mock Recharts ResponsiveContainer to bypass JSDOM width/height calculations
jest.mock('recharts', () => {
  const OriginalRecharts = jest.requireActual('recharts');
  return {
    ...OriginalRecharts,
    ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>
  };
});

describe('Frontend Components Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // ==========================================
  // Register Page Validation Form Tests
  // ==========================================
  test('Register Form validation and pass checks', () => {
    render(<Register />);

    // Check titles
    expect(screen.getByText('Create Account')).toBeInTheDocument();

    const usernameInput = screen.getByLabelText(/username \/ email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const registerButton = screen.getByRole('button', { name: /register now/i });

    // Button should be disabled initially
    expect(registerButton).toBeDisabled();

    // Type valid username, weak password
    fireEvent.change(usernameInput, { target: { value: 'testuser@gmail.com' } });
    fireEvent.change(passwordInput, { target: { value: 'weak' } });

    // Password warning validation checklist elements should show "close" (error)
    expect(screen.getByText('8+ characters')).toBeInTheDocument();
    expect(registerButton).toBeDisabled();

    // Type strong password
    fireEvent.change(passwordInput, { target: { value: 'Str0ngP@ss!' } });

    // Form button should now be enabled
    expect(registerButton).not.toBeDisabled();
  });

  // ==========================================
  // OTP Verification Interface Tests
  // ==========================================
  test('OTP Verification state management and length warnings', () => {
    // Mock not logged in
    authService.isLoggedIn.mockReturnValue(false);

    render(<VerifyOtp />);

    expect(screen.getByText('Verify Your Email')).toBeInTheDocument();

    const otpInput = screen.getByLabelText(/6-digit verification code/i);
    const verifyButton = screen.getByRole('button', { name: /verify code/i });

    // Should be disabled when length is not 6
    fireEvent.change(otpInput, { target: { value: '123' } });
    expect(verifyButton).toBeDisabled();

    // Should be enabled when length is 6 numeric digits
    fireEvent.change(otpInput, { target: { value: '123456' } });
    expect(verifyButton).not.toBeDisabled();

    // Should remain disabled if letters are input (not numeric)
    fireEvent.change(otpInput, { target: { value: '123a56' } });
    expect(verifyButton).toBeDisabled();
  });

  test('OTP Verification incorrect code shows error message', async () => {
    authService.isLoggedIn.mockReturnValue(false);
    API.post.mockRejectedValueOnce({
      response: { data: 'Invalid OTP code copy' }
    });

    render(<VerifyOtp />);

    const otpInput = screen.getByLabelText(/6-digit verification code/i);
    const verifyButton = screen.getByRole('button', { name: /verify code/i });

    fireEvent.change(otpInput, { target: { value: '111111' } });
    fireEvent.click(verifyButton);

    await waitFor(() => {
      expect(screen.getByText('Invalid OTP code copy')).toBeInTheDocument();
    });
  });

  test('OTP Verification correct code accepted', async () => {
    authService.isLoggedIn.mockReturnValue(false);
    
    API.post.mockResolvedValueOnce({
      data: { token: 'mock-jwt-token', role: 'ROLE_USER', username: 'verify@gmail.com' }
    });

    render(<VerifyOtp />);

    const otpInput = screen.getByLabelText(/6-digit verification code/i);
    const verifyButton = screen.getByRole('button', { name: /verify code/i });

    fireEvent.change(otpInput, { target: { value: '123456' } });
    fireEvent.click(verifyButton);

    // Verify it calls API.post
    expect(API.post).toHaveBeenCalledWith('/api/auth/verify-otp', {
      username: '',
      otpCode: '123456'
    });

    await waitFor(() => {
      expect(screen.getByText('Email verified successfully! Logging in...')).toBeInTheDocument();
    });

    // Fast-forward 1.5 seconds timer
    act(() => {
      jest.advanceTimersByTime(1500);
    });

    expect(authService.saveLogin).toHaveBeenCalledWith('mock-jwt-token', {
      username: 'verify@gmail.com',
      role: 'ROLE_USER'
    });

    const navigateSpy = useNavigate();
    expect(navigateSpy).toHaveBeenCalledWith('/complete-profile');
  });

  test('OTP Verification resend button cooldown timer logic', async () => {
    authService.isLoggedIn.mockReturnValue(false);
    API.post.mockResolvedValueOnce({});

    render(<VerifyOtp />);

    const resendBtn = screen.getByRole('button', { name: /resend code/i });
    expect(resendBtn).toBeEnabled();

    // Trigger resend
    fireEvent.click(resendBtn);

    expect(API.post).toHaveBeenCalledWith('/api/auth/resend-otp', { username: '' });

    await waitFor(() => {
      expect(screen.getByText('A new verification code has been sent to your email.')).toBeInTheDocument();
    });

    // Check button shows countdown and is disabled
    expect(screen.getByRole('button', { name: /resend code in 60s/i })).toBeDisabled();

    // Advance 1s
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('button', { name: /resend code in 59s/i })).toBeDisabled();
  });

  // ==========================================
  // Zone / Complete Profile Page Tests
  // ==========================================
  test('CompleteProfile page fetches zones and submits correctly', async () => {
    authService.isLoggedIn.mockReturnValue(true);

    const mockZones = [
      { id: 1, name: 'Main Zone', location: 'Sector A', waterLevel: 75.0, status: 'ACTIVE' }
    ];
    API.get.mockResolvedValueOnce({ data: mockZones });
    API.post.mockResolvedValueOnce({
      data: { token: 'new-profile-jwt', role: 'ROLE_USER', username: 'profileuser@gmail.com' }
    });

    render(<CompleteProfile />);

    // Verification of zones loading
    await waitFor(() => {
      expect(screen.getByText('Main Zone')).toBeInTheDocument();
    });

    const addressInput = screen.getByLabelText(/address/i);
    const usageInput = screen.getByLabelText(/water usage/i);
    const submitBtn = screen.getByRole('button', { name: /complete profile setup/i });

    // Enter details
    fireEvent.change(addressInput, { target: { value: '456 Main Highway' } });
    fireEvent.change(usageInput, { target: { value: '350' } });

    // Submit
    fireEvent.click(submitBtn);

    expect(API.post).toHaveBeenCalledWith('/api/consumers/complete-profile', {
      zoneId: 1,
      initialUsageLiters: 350.0,
      address: '456 Main Highway'
    });

    await waitFor(() => {
      expect(authService.saveLogin).toHaveBeenCalledWith('new-profile-jwt', {
        username: 'profileuser@gmail.com',
        role: 'ROLE_USER'
      });
      const navigateSpy = useNavigate();
      expect(navigateSpy).toHaveBeenCalledWith('/consumers');
    });
  });

  test('CompleteProfile page rejects zero or invalid usage', async () => {
    authService.isLoggedIn.mockReturnValue(true);
    const mockZones = [
      { id: 1, name: 'Main Zone', location: 'Sector A', waterLevel: 75.0, status: 'ACTIVE' }
    ];
    API.get.mockResolvedValueOnce({ data: mockZones });

    render(<CompleteProfile />);

    await waitFor(() => {
      expect(screen.getByText('Main Zone')).toBeInTheDocument();
    });

    const addressInput = screen.getByLabelText(/address/i);
    const usageInput = screen.getByLabelText(/water usage/i);
    const submitBtn = screen.getByRole('button', { name: /complete profile setup/i });

    // Scenario A: empty address
    fireEvent.change(addressInput, { target: { value: '' } });
    fireEvent.change(usageInput, { target: { value: '150' } });
    fireEvent.click(submitBtn);

    expect(screen.getByText('Please enter your address.')).toBeInTheDocument();

    // Scenario B: zero water usage
    fireEvent.change(addressInput, { target: { value: '123 Address' } });
    fireEvent.change(usageInput, { target: { value: '0' } });
    fireEvent.click(submitBtn);

    expect(screen.getByText('Initial water usage must be greater than 0')).toBeInTheDocument();

    // Scenario C: exceeding max usage
    fireEvent.change(usageInput, { target: { value: '11000' } });
    fireEvent.click(submitBtn);

    expect(screen.getByText('Initial water usage cannot exceed 10000 liters')).toBeInTheDocument();
  });

  // ==========================================
  // Route Guarding flow redirection
  // ==========================================
  test('Route Guard redirects unauthenticated user to login', () => {
    authService.isLoggedIn.mockReturnValue(false);

    render(
      <ProtectedRoute>
        <div data-testid="protected-content">Secret Dashboard</div>
      </ProtectedRoute>
    );

    // Verify it redirects
    expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/login');
  });

  test('Route Guard redirects user with pending profile to complete-profile', async () => {
    authService.isLoggedIn.mockReturnValue(true);
    authService.getUser.mockReturnValue({ username: 'user@test.com', role: 'ROLE_USER', hasProfile: false });

    // Mock user/me endpoint returning raw profile status
    API.get.mockResolvedValue({ data: { hasProfile: false } });

    render(
      <ProtectedRoute>
        <div data-testid="protected-content">Secret Dashboard</div>
      </ProtectedRoute>
    );

    // Wait for async auth inspection to complete
    await waitFor(() => {
      expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
      expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/complete-profile');
    });
  });

  test('Route Guard blocks admin-only pages for ROLE_USER accounts', async () => {
    authService.isLoggedIn.mockReturnValue(true);
    authService.getUser.mockReturnValue({ username: 'user@test.com', role: 'ROLE_USER', hasProfile: true });

    API.get.mockResolvedValue({ data: { hasProfile: true } });

    render(
      <ProtectedRoute adminOnly={true}>
        <div data-testid="admin-content">Admin Portal</div>
      </ProtectedRoute>
    );

    await waitFor(() => {
      expect(screen.queryByTestId('admin-content')).not.toBeInTheDocument();
      expect(screen.getByTestId('navigate')).toHaveAttribute('data-to', '/consumers');
    });
  });

  // ==========================================
  // Dashboard prediction chart rendering view
  // ==========================================
  test('PredictionDashboard renders AreaCharts correctly with mock data', async () => {
    const mockZones = [{ id: 1, name: 'North Zone' }];

    API.get.mockImplementation((url) => {
      if (url.includes('/api/predictions/all')) {
        return Promise.resolve({ data: [] });
      }
      if (url.includes('/api/predictions/zone/1')) {
        return Promise.resolve({
          data: {
            insight: 'Consumption is increasing slightly.',
            anomaly: false,
            trend: 'INCREASING',
            predictions: [
              { predictionDate: '2026-07-21', predictedUsage: 450.0, averageBaseline: 400.0, anomaly: false }
            ],
            chartData: [
              { date: '2026-07-20', actual: 420.0, predicted: null },
              { date: '2026-07-21', actual: null, predicted: 450.0 }
            ]
          }
        });
      }
      return Promise.reject(new Error('Unknown url'));
    });

    render(<PredictionDashboard zones={mockZones} />);

    // Expect header or title
    expect(screen.getByText('Smart Analytics — Water Prediction')).toBeInTheDocument();

    // Wait for data load and check that the recharts/container is correctly outputted
    await waitFor(() => {
      expect(screen.getByText('Actual vs Predicted Usage (14-Day View)')).toBeInTheDocument();
      expect(screen.getByTestId('responsive-container')).toBeInTheDocument();
    });
  });

  test('PredictionDashboard handles empty prediction states without crashing', async () => {
    // Empty zones list
    render(<PredictionDashboard zones={[]} />);

    // Ensure it renders key layout without crash
    expect(screen.getByText('Smart Analytics — Water Prediction')).toBeInTheDocument();
  });
});
