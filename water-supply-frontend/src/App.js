import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyOtp from "./pages/VerifyOtp";
import Dashboard from "./pages/DashboardPage";
import Consumers from "./pages/ConsumersPage";
import ZonesPage from "./pages/ZonesPage";
import LeakagesPage from "./pages/LeakagesPage";
import MaintenancePage from "./pages/MaintenancePage";
import BillsPage from "./pages/BillsPage";
import ComplaintsPage from "./pages/ComplaintsPage";
import ProtectedRoute from "./components/ProtectedRoute";
import CompleteProfile from "./pages/CompleteProfile";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route
          path="/complete-profile"
          element={
            <ProtectedRoute>
              <CompleteProfile />
            </ProtectedRoute>
          }
        />

        {/* Root Redirect handler inside ProtectedRoute */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Navigate to="/consumers" replace />
            </ProtectedRoute>
          }
        />

        {/* ADMIN ONLY ROUTES */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute adminOnly>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        
        {/* SHARED ROUTES (Content changes based on role) */}
        <Route
          path="/consumers"
          element={
            <ProtectedRoute>
              <Consumers />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/zones"
          element={
            <ProtectedRoute>
              <ZonesPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/leakages"
          element={
            <ProtectedRoute>
              <LeakagesPage />
            </ProtectedRoute>
          }
        />
        
        <Route
          path="/maintenance"
          element={
            <ProtectedRoute adminOnly>
              <MaintenancePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/bills"
          element={
            <ProtectedRoute>
              <BillsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/complaints"
          element={
            <ProtectedRoute>
              <ComplaintsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;