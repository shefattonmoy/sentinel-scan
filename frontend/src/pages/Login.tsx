// frontend/src/pages/Login.tsx (FULL FIXED)
import React, { useState } from "react";
import { useNavigate, useLocation, Link as RouterLink } from "react-router-dom";
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Link,
  Alert,
  InputAdornment,
  IconButton,
  CircularProgress,
  alpha,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  Security,
  Email,
  Lock,
  ArrowForward,
  PhonelinkLock,
} from "@mui/icons-material";
import { useAuth } from "../contexts/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [totpCode, setTotpCode] = useState("");

  const { login } = useAuth(); // USE AUTH CONTEXT
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from?.pathname || "/dashboard";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const needs2FA = await login(email, password, totpCode || undefined);

      if (needs2FA) {
        setRequires2FA(true);
        return;
      }

      // Login successful - AuthContext already set user + tokens
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(
        typeof err === "string"
          ? err
          : err.response?.data?.error || "Invalid credentials",
      );
    } finally {
      setLoading(false);
    }
  };

  const textFieldSx = {
    "& .MuiOutlinedInput-root": {
      bgcolor: alpha("#0f172a", 0.5),
      borderRadius: 1.5,
      color: "#e2e8f0",
      "& fieldset": { borderColor: alpha("#334155", 0.5) },
      "&:hover fieldset": { borderColor: alpha("#6366f1", 0.4) },
      "&.Mui-focused fieldset": { borderColor: "#6366f1" },
    },
    "& .MuiOutlinedInput-input::placeholder": { color: "#475569" },
  };

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background:
          "linear-gradient(135deg, #0f172a 0%, #1a1a2e 50%, #0f172a 100%)",
        px: 2,
      }}
    >
      <Card
        sx={{
          maxWidth: 440,
          width: "100%",
          bgcolor: alpha("#1e293b", 0.9),
          backdropFilter: "blur(20px)",
          border: "1px solid",
          borderColor: alpha("#334155", 0.6),
          borderRadius: 3,
          boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 5 } }}>
          <Box sx={{ textAlign: "center", mb: 4 }}>
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: 2.5,
                mx: "auto",
                mb: 2.5,
                background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 30px rgba(99, 102, 241, 0.4)",
              }}
            >
              <Security sx={{ color: "white", fontSize: 32 }} />
            </Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                mb: 1,
              }}
            >
              {requires2FA ? "Two-Factor Auth" : "Welcome Back"}
            </Typography>
            <Typography variant="body2" sx={{ color: "#64748b" }}>
              {requires2FA
                ? "Enter the 6-digit code from your authenticator app"
                : "Sign in to your dashboard"}
            </Typography>
          </Box>

          {error && (
            <Alert
              severity="error"
              sx={{
                mb: 3,
                bgcolor: alpha("#ef4444", 0.1),
                border: "1px solid",
                borderColor: alpha("#ef4444", 0.3),
                color: "#fca5a5",
                borderRadius: 1.5,
              }}
            >
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            {!requires2FA ? (
              <>
                <TextField
                  fullWidth
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  sx={{ mb: 2.5, ...textFieldSx }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Email sx={{ color: "#475569", fontSize: 18 }} />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <TextField
                  fullWidth
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  sx={{ mb: 3, ...textFieldSx }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock sx={{ color: "#475569", fontSize: 18 }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword(!showPassword)}
                            edge="end"
                            size="small"
                            sx={{ color: "#475569" }}
                          >
                            {showPassword ? (
                              <VisibilityOff sx={{ fontSize: 18 }} />
                            ) : (
                              <Visibility sx={{ fontSize: 18 }} />
                            )}
                          </IconButton>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </>
            ) : (
              <TextField
                fullWidth
                label="6-Digit Code"
                value={totpCode}
                onChange={(e) =>
                  setTotpCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                }
                required
                sx={{ mb: 3, ...textFieldSx }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <PhonelinkLock
                          sx={{ color: "#475569", fontSize: 18 }}
                        />
                      </InputAdornment>
                    ),
                  },
                  htmlInput: {
                    maxLength: 6,
                    inputMode: "numeric",
                    autoComplete: "one-time-code",
                  },
                }}
              />
            )}
            <Button
              type="submit"
              fullWidth
              size="large"
              disabled={loading}
              sx={{
                py: 1.5,
                background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                borderRadius: 1.5,
                textTransform: "none",
                fontWeight: 600,
                fontSize: 15,
                color: "white",
                boxShadow: "0 4px 20px rgba(99,102,241,0.4)",
                "&:hover": { boxShadow: "0 8px 30px rgba(99,102,241,0.6)" },
              }}
            >
              {loading ? (
                <CircularProgress size={24} sx={{ color: "white" }} />
              ) : (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  {requires2FA ? "Verify" : "Sign In"}{" "}
                  <ArrowForward sx={{ fontSize: 18 }} />
                </Box>
              )}
            </Button>
            {requires2FA && (
              <Button
                fullWidth
                size="small"
                onClick={() => {
                  setRequires2FA(false);
                  setTotpCode("");
                }}
                sx={{ mt: 1, color: "#64748b", textTransform: "none" }}
              >
                ← Back to login
              </Button>
            )}
          </form>

          {!requires2FA && (
            <Box sx={{ textAlign: "center", mt: 3 }}>
              <Typography variant="body2" sx={{ color: "#64748b" }}>
                Don't have an account?{" "}
                <Link
                  component={RouterLink}
                  to="/register"
                  sx={{
                    color: "#818cf8",
                    fontWeight: 600,
                    textDecoration: "none",
                    "&:hover": { color: "#6366f1" },
                  }}
                >
                  Sign Up
                </Link>
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
