import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./contexts/AuthContext";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Websites from "./pages/Websites";
import ScanDetails from "./pages/ScanDetails";
import Reports from "./pages/Reports";
import Profile from "./pages/Profile";
import ReportPDF from "./pages/ReportPDF";
import ReportJSON from "./pages/ReportJSON";
import ReportCSV from "./pages/ReportCSV";
import Checklist from "./pages/Checklist";
import Compare from "./pages/Compare";
import Notifications from "./pages/Notifications";
import AuditLog from "./pages/AuditLog";
import Monitoring from "./pages/Monitoring";

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#6366f1" },
    background: { default: "#0f172a", paper: "#1e293b" },
  },
});

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <AuthProvider>
            <Toaster position="top-right" />
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="websites" element={<Websites />} />
                <Route path="scans/:scanId" element={<ScanDetails />} />
                <Route
                  path="scans/:scanId/report/pdf"
                  element={<ReportPDF />}
                />
                <Route
                  path="scans/:scanId/report/json"
                  element={<ReportJSON />}
                />
                <Route
                  path="scans/:scanId/report/csv"
                  element={<ReportCSV />}
                />
                <Route path="scans/:scanId/checklist" element={<Checklist />} />
                <Route path="reports" element={<Reports />} />
                <Route path="profile" element={<Profile />} />
                <Route path="compare" element={<Compare />} />
                <Route path="notifications" element={<Notifications />} />
                <Route path="audit" element={<AuditLog />} />
                <Route path="monitoring" element={<Monitoring />} />
              </Route>
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
