import React, { useState, useRef } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Avatar,
  alpha,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Chip,
  Divider,
  Alert,
  Grid,
  IconButton,
  Container,
} from "@mui/material";
import {
  Security,
  QrCode,
  Lock,
  CheckCircle,
  Cancel,
  CameraAlt,
  Edit,
  Save,
} from "@mui/icons-material";
import { useAuth } from "../contexts/AuthContext";
import api from "../services/api";
import toast from "react-hot-toast";

export default function Profile() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [disableOpen, setDisableOpen] = useState(false);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    bio: "",
    phone: "",
    company: "",
    job_title: "",
    website: "",
    organization: "",
  });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Initialize form data from user
  React.useEffect(() => {
    if (user) {
      setFormData({
        first_name: (user as any).first_name || "",
        last_name: (user as any).last_name || "",
        bio: (user as any).bio || "",
        phone: (user as any).phone || "",
        company: (user as any).company || "",
        job_title: (user as any).job_title || "",
        website: (user as any).website || "",
        organization: (user as any).organization || "",
      });
    }
  }, [user]);

  const handleSetup2FA = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.post("/auth/setup-2fa/");
      setQrCode(response.data.qr_code);
      setSecret(response.data.secret);
      setSetupOpen(true);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to setup 2FA");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async () => {
    if (verifyCode.length !== 6) {
      setError("Enter a valid 6-digit code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post("/auth/verify-2fa/", { code: verifyCode });
      toast.success("2FA enabled!");
      setSetupOpen(false);
      setVerifyCode("");
      setQrCode("");
      setSecret("");
      window.location.reload();
    } catch (err: any) {
      setError(err.response?.data?.error || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const handleDisable2FA = async () => {
    if (disableCode.length !== 6) {
      setError("Enter a valid 6-digit code");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post("/auth/disable-2fa/", { code: disableCode });
      toast.success("2FA disabled!");
      setDisableOpen(false);
      setDisableCode("");
      window.location.reload();
    } catch (err: any) {
      setError(err.response?.data?.error || "Invalid code");
    } finally {
      setLoading(false);
    }
  };

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatar(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value) data.append(key, value);
      });
      if (avatar) data.append("avatar", avatar);
      await api.patch("/auth/profile/", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Profile updated!");
      setEditing(false);
      window.location.reload();
    } catch (err: any) {
      toast.error("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const textFieldSx = {
    "& .MuiOutlinedInput-root": {
      bgcolor: alpha("#0f172a", 0.5),
      color: "#e2e8f0",
      "& fieldset": { borderColor: alpha("#334155", 0.5) },
      "&.Mui-focused fieldset": { borderColor: "#6366f1" },
    },
  };

  if (!user) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
        }}
      >
        <CircularProgress sx={{ color: "#818cf8" }} />
      </Box>
    );
  }

  return (
    <Container maxWidth="md">
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 4,
        }}
      >
        <Typography
          variant="h4"
          sx={{
            fontWeight: 800,
            background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Profile
        </Typography>
        <Button
          variant={editing ? "contained" : "outlined"}
          startIcon={editing ? <Save /> : <Edit />}
          onClick={editing ? handleSave : () => setEditing(true)}
          disabled={loading}
          sx={{
            borderColor: editing ? undefined : alpha("#818cf8", 0.5),
            color: editing ? "white" : "#818cf8",
            background: editing
              ? "linear-gradient(135deg, #6366f1, #8b5cf6)"
              : "transparent",
            borderRadius: 1.5,
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          {loading ? (
            <CircularProgress size={20} />
          ) : editing ? (
            "Save Changes"
          ) : (
            "Edit Profile"
          )}
        </Button>
      </Box>

      <Card
        sx={{
          bgcolor: "#1a2332",
          border: "1px solid",
          borderColor: alpha("#334155", 0.6),
          borderRadius: 2.5,
          mb: 3,
        }}
      >
        <CardContent sx={{ p: 4 }}>
          {/* Avatar */}
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              mb: 4,
            }}
          >
            <Box sx={{ position: "relative", mb: 2 }}>
              <Avatar
                src={avatarPreview || (user as any)?.avatar || undefined}
                sx={{
                  width: 120,
                  height: 120,
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  fontSize: 48,
                  fontWeight: 700,
                  boxShadow: "0 8px 25px rgba(99,102,241,0.4)",
                  cursor: editing ? "pointer" : "default",
                }}
                onClick={editing ? handleAvatarClick : undefined}
              >
                {user?.username?.[0]?.toUpperCase() || "U"}
              </Avatar>
              {editing && (
                <IconButton
                  onClick={handleAvatarClick}
                  sx={{
                    position: "absolute",
                    bottom: 0,
                    right: 0,
                    bgcolor: "#6366f1",
                    color: "white",
                    "&:hover": { bgcolor: "#5558e6" },
                    width: 36,
                    height: 36,
                  }}
                >
                  <CameraAlt sx={{ fontSize: 18 }} />
                </IconButton>
              )}
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="image/*"
                onChange={handleAvatarChange}
              />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: "#e2e8f0" }}>
              {user?.username}
            </Typography>
            <Typography variant="body1" sx={{ color: "#64748b" }}>
              {user?.email}
            </Typography>
          </Box>

          <Divider sx={{ borderColor: alpha("#334155", 0.5), mb: 4 }} />

          {/* Fields */}
          <Grid container spacing={2}>
            {[
              { label: "First Name", key: "first_name" },
              { label: "Last Name", key: "last_name" },
              { label: "Phone", key: "phone" },
              { label: "Company", key: "company" },
              { label: "Job Title", key: "job_title" },
              { label: "Website", key: "website" },
              { label: "Organization", key: "organization" },
            ].map((item) => (
              <Grid size={{ xs: 12, sm: 6 }} key={item.key}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 1.5,
                    bgcolor: alpha("#6366f1", 0.04),
                    border: "1px solid",
                    borderColor: alpha("#334155", 0.3),
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#64748b",
                      textTransform: "uppercase",
                      letterSpacing: 1,
                    }}
                  >
                    {item.label}
                  </Typography>
                  {editing ? (
                    <TextField
                      fullWidth
                      size="small"
                      value={(formData as any)[item.key] || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, [item.key]: e.target.value })
                      }
                      sx={{ mt: 0.5, ...textFieldSx }}
                    />
                  ) : (
                    <Typography
                      variant="body2"
                      sx={{ color: "#e2e8f0", fontWeight: 500, mt: 0.5 }}
                    >
                      {(user as any)?.[item.key] ||
                        (formData as any)[item.key] ||
                        "—"}
                    </Typography>
                  )}
                </Box>
              </Grid>
            ))}
            <Grid size={{ xs: 12 }}>
              <Box
                sx={{
                  p: 2,
                  borderRadius: 1.5,
                  bgcolor: alpha("#6366f1", 0.04),
                  border: "1px solid",
                  borderColor: alpha("#334155", 0.3),
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: "#64748b",
                    textTransform: "uppercase",
                    letterSpacing: 1,
                  }}
                >
                  Bio
                </Typography>
                {editing ? (
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    size="small"
                    value={formData.bio || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, bio: e.target.value })
                    }
                    sx={{ mt: 0.5, ...textFieldSx }}
                  />
                ) : (
                  <Typography
                    variant="body2"
                    sx={{ color: "#e2e8f0", fontWeight: 500, mt: 0.5 }}
                  >
                    {(user as any)?.bio || "No bio added yet."}
                  </Typography>
                )}
              </Box>
            </Grid>
          </Grid>

          <Divider sx={{ borderColor: alpha("#334155", 0.5), my: 4 }} />

          {/* 2FA */}
          <Box>
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
                color: "#e2e8f0",
                mb: 3,
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <Security sx={{ color: "#818cf8" }} /> Two-Factor Authentication
            </Typography>
            <Box
              sx={{
                p: 3,
                borderRadius: 2,
                bgcolor: alpha("#6366f1", 0.04),
                border: "1px solid",
                borderColor: alpha("#334155", 0.3),
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 2,
                }}
              >
                <Box>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <Typography
                      variant="subtitle1"
                      sx={{ color: "#e2e8f0", fontWeight: 600 }}
                    >
                      2FA Status
                    </Typography>
                    <Chip
                      label={
                        (user as any)?.is_2fa_enabled ? "Enabled" : "Disabled"
                      }
                      size="small"
                      icon={
                        (user as any)?.is_2fa_enabled ? (
                          <CheckCircle sx={{ fontSize: 14 }} />
                        ) : (
                          <Cancel sx={{ fontSize: 14 }} />
                        )
                      }
                      sx={{
                        bgcolor: (user as any)?.is_2fa_enabled
                          ? alpha("#10b981", 0.15)
                          : alpha("#ef4444", 0.15),
                        color: (user as any)?.is_2fa_enabled
                          ? "#10b981"
                          : "#ef4444",
                        fontWeight: 600,
                      }}
                    />
                  </Box>
                </Box>
                <Button
                  variant={
                    (user as any)?.is_2fa_enabled ? "outlined" : "contained"
                  }
                  startIcon={
                    (user as any)?.is_2fa_enabled ? <Lock /> : <QrCode />
                  }
                  onClick={
                    (user as any)?.is_2fa_enabled
                      ? () => setDisableOpen(true)
                      : handleSetup2FA
                  }
                  disabled={loading}
                  sx={{
                    borderColor: (user as any)?.is_2fa_enabled
                      ? alpha("#ef4444", 0.4)
                      : undefined,
                    color: (user as any)?.is_2fa_enabled ? "#ef4444" : "white",
                    background: (user as any)?.is_2fa_enabled
                      ? "transparent"
                      : "linear-gradient(135deg, #6366f1, #8b5cf6)",
                    borderRadius: 1.5,
                    textTransform: "none",
                    fontWeight: 600,
                  }}
                >
                  {(user as any)?.is_2fa_enabled ? "Disable 2FA" : "Enable 2FA"}
                </Button>
              </Box>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Setup 2FA Dialog */}
      <Dialog
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        slotProps={{
          paper: {
            sx: {
              bgcolor: "#1e293b",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
              maxWidth: 480,
            },
          },
        }}
      >
        <DialogTitle
          sx={{ color: "#e2e8f0", fontWeight: 600, textAlign: "center", pt: 3 }}
        >
          <QrCode sx={{ color: "#818cf8", fontSize: 32, mb: 1 }} />
          <br />
          Setup 2FA
        </DialogTitle>
        <DialogContent>
          {qrCode && (
            <Box sx={{ textAlign: "center", mb: 3 }}>
              <img
                src={qrCode}
                alt="QR"
                style={{ width: 200, height: 200, borderRadius: 12 }}
              />
            </Box>
          )}
          <Box
            sx={{
              p: 2,
              borderRadius: 1.5,
              bgcolor: alpha("#0f172a", 0.5),
              mb: 3,
            }}
          >
            <Typography variant="caption" sx={{ color: "#64748b" }}>
              Manual secret:
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: "#e2e8f0",
                fontFamily: "monospace",
                fontWeight: 600,
              }}
            >
              {secret}
            </Typography>
          </Box>
          {error && (
            <Alert
              severity="error"
              sx={{ mb: 2, bgcolor: alpha("#ef4444", 0.1) }}
            >
              {error}
            </Alert>
          )}
          <TextField
            fullWidth
            label="6-Digit Code"
            value={verifyCode}
            onChange={(e) =>
              setVerifyCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
            }
            sx={{
              "& .MuiOutlinedInput-root": {
                bgcolor: alpha("#0f172a", 0.5),
                color: "#e2e8f0",
                "& fieldset": { borderColor: alpha("#334155", 0.5) },
              },
            }}
            slotProps={{ htmlInput: { maxLength: 6, inputMode: "numeric" } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, justifyContent: "center" }}>
          <Button
            onClick={() => setSetupOpen(false)}
            sx={{ color: "#64748b", textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleVerify2FA}
            disabled={loading}
            sx={{
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            {loading ? <CircularProgress size={20} /> : "Verify & Enable"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Disable 2FA Dialog */}
      <Dialog
        open={disableOpen}
        onClose={() => setDisableOpen(false)}
        slotProps={{
          paper: {
            sx: {
              bgcolor: "#1e293b",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
              maxWidth: 420,
            },
          },
        }}
      >
        <DialogTitle
          sx={{ color: "#e2e8f0", fontWeight: 600, textAlign: "center", pt: 3 }}
        >
          <Lock sx={{ color: "#ef4444", fontSize: 32, mb: 1 }} />
          <br />
          Disable 2FA
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            fullWidth
            label="6-Digit Code"
            value={disableCode}
            onChange={(e) =>
              setDisableCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
            }
            sx={{
              "& .MuiOutlinedInput-root": {
                bgcolor: alpha("#0f172a", 0.5),
                color: "#e2e8f0",
              },
            }}
            slotProps={{ htmlInput: { maxLength: 6, inputMode: "numeric" } }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, justifyContent: "center" }}>
          <Button
            onClick={() => setDisableOpen(false)}
            sx={{ color: "#64748b" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleDisable2FA}
            sx={{
              background: "linear-gradient(135deg, #ef4444, #dc2626)",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Disable 2FA
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
