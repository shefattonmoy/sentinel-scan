import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
  alpha,
  LinearProgress,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import {
  Add as AddIcon,
  Language,
  Verified,
  GppBad,
  Delete,
  Scanner,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";

export default function Websites() {
  const [websites, setWebsites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [newWebsite, setNewWebsite] = useState({ name: "", url: "" });
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchWebsites();
  }, []);

  const fetchWebsites = async () => {
    try {
      const response = await api.get("/websites/");
      setWebsites(
        Array.isArray(response.data)
          ? response.data
          : response.data.results || [],
      );
    } catch (error) {
      console.error("Failed to fetch websites:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newWebsite.name || !newWebsite.url) return;
    setAdding(true);
    try {
      await api.post("/websites/", newWebsite);
      toast.success("Website added successfully!");
      setOpenDialog(false);
      setNewWebsite({ name: "", url: "" });
      fetchWebsites();
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to add website");
    } finally {
      setAdding(false);
    }
  };

  const handleVerify = async (id: string) => {
    try {
      await api.post(`/websites/${id}/verify/`, { method: "dns" });
      toast.success("Website verified!");
      fetchWebsites();
    } catch (error) {
      toast.error("Verification failed");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this website?")) return;
    try {
      await api.delete(`/websites/${id}/`);
      toast.success("Website deleted");
      fetchWebsites();
    } catch (error) {
      toast.error("Failed to delete");
    }
  };

  const handleScan = async (id: string) => {
    try {
      const response = await api.post("/scans/", {
        website_id: id,
        scan_type: "full",
      });
      toast.success("Scan started!");
      navigate(`/scans/${response.data.scan_id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to start scan");
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
        }}
      >
        <LinearProgress sx={{ width: 300, borderRadius: 4, height: 4 }} />
      </Box>
    );
  }

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 4,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Websites
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
            Manage your monitored websites
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setOpenDialog(true)}
          sx={{
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            borderRadius: 1.5,
            px: 3,
            textTransform: "none",
            fontWeight: 600,
            boxShadow: "0 4px 15px rgba(99,102,241,0.4)",
          }}
        >
          Add Website
        </Button>
      </Box>

      {websites.length > 0 ? (
        <Grid container spacing={2.5}>
          {websites.map((site: any) => (
            <Grid size={{ xs: 12, sm: 6, lg: 4 }} key={site.id}>
              <Card
                sx={{
                  bgcolor: "#1a2332",
                  border: "1px solid",
                  borderColor: alpha("#334155", 0.6),
                  borderRadius: 2.5,
                  transition: "all 0.3s ease",
                  "&:hover": {
                    borderColor: alpha("#6366f1", 0.4),
                    transform: "translateY(-3px)",
                  },
                  "&::before": {
                    content: '""',
                    display: "block",
                    height: 3,
                    background: site.is_verified
                      ? "linear-gradient(90deg, #10b981, #34d399)"
                      : "linear-gradient(90deg, #f59e0b, #fbbf24)",
                  },
                }}
              >
                <CardContent sx={{ p: 2.5 }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      mb: 2,
                    }}
                  >
                    <Box
                      sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
                    >
                      <Language sx={{ color: "#818cf8" }} />
                      <Box>
                        <Typography
                          sx={{
                            fontWeight: 600,
                            color: "#e2e8f0",
                            fontSize: 15,
                          }}
                        >
                          {site.name}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "#64748b" }}>
                          {site.url}
                        </Typography>
                      </Box>
                    </Box>
                    <Tooltip title="Delete">
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(site.id)}
                        sx={{
                          color: "#475569",
                          "&:hover": { color: "#ef4444" },
                        }}
                      >
                        <Delete sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
                    {/* Always show score box, even if 0 */}
                    <Box
                      sx={{
                        bgcolor: alpha(
                          (site.last_scan_score ?? 0) >= 80
                            ? "#10b981"
                            : (site.last_scan_score ?? 0) >= 50
                              ? "#f59e0b"
                              : "#ef4444",
                          0.1,
                        ),
                        borderRadius: 1.5,
                        px: 1.5,
                        py: 0.8,
                        textAlign: "center",
                        border: "1px solid",
                        borderColor: alpha(
                          (site.last_scan_score ?? 0) >= 80
                            ? "#10b981"
                            : (site.last_scan_score ?? 0) >= 50
                              ? "#f59e0b"
                              : "#ef4444",
                          0.3,
                        ),
                      }}
                    >
                      <Typography
                        sx={{
                          fontWeight: 700,
                          color:
                            (site.last_scan_score ?? 0) >= 80
                              ? "#10b981"
                              : (site.last_scan_score ?? 0) >= 50
                                ? "#f59e0b"
                                : "#ef4444",
                          fontSize: 18,
                        }}
                      >
                        {site.last_scan_score !== null &&
                        site.last_scan_score !== undefined
                          ? site.last_scan_score
                          : "—"}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          color:
                            (site.last_scan_score ?? 0) >= 80
                              ? "#10b981"
                              : (site.last_scan_score ?? 0) >= 50
                                ? "#f59e0b"
                                : "#ef4444",
                          fontSize: 10,
                        }}
                      >
                        /100
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        bgcolor: alpha("#6366f1", 0.06),
                        borderRadius: 1.5,
                        px: 1.5,
                        py: 0.8,
                        textAlign: "center",
                        border: "1px solid",
                        borderColor: alpha("#6366f1", 0.1),
                      }}
                    >
                      <Typography
                        sx={{ fontWeight: 700, color: "#818cf8", fontSize: 18 }}
                      >
                        {site.total_scans || 0}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ color: "#64748b", fontSize: 10 }}
                      >
                        scans
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                        flex: 1,
                        justifyContent: "center",
                        bgcolor: site.is_verified
                          ? alpha("#10b981", 0.06)
                          : alpha("#f59e0b", 0.06),
                        borderRadius: 1.5,
                        border: "1px solid",
                        borderColor: site.is_verified
                          ? alpha("#10b981", 0.1)
                          : alpha("#f59e0b", 0.1),
                      }}
                    >
                      {site.is_verified ? (
                        <Verified sx={{ color: "#10b981", fontSize: 16 }} />
                      ) : (
                        <GppBad sx={{ color: "#f59e0b", fontSize: 16 }} />
                      )}
                      <Typography
                        variant="caption"
                        sx={{
                          color: site.is_verified ? "#10b981" : "#f59e0b",
                          fontWeight: 500,
                        }}
                      >
                        {site.is_verified ? "Verified" : "Pending"}
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: "flex", gap: 1 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      size="small"
                      startIcon={<Scanner />}
                      onClick={() => handleScan(site.id)}
                      sx={{
                        background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                        borderRadius: 1,
                        textTransform: "none",
                        fontSize: 12,
                        py: 0.8,
                      }}
                    >
                      Scan Now
                    </Button>
                    {!site.is_verified && (
                      <Button
                        fullWidth
                        variant="outlined"
                        size="small"
                        startIcon={<Verified />}
                        onClick={() => handleVerify(site.id)}
                        sx={{
                          borderColor: alpha("#10b981", 0.4),
                          color: "#10b981",
                          borderRadius: 1,
                          textTransform: "none",
                          fontSize: 12,
                          py: 0.8,
                          "&:hover": {
                            borderColor: "#10b981",
                            bgcolor: alpha("#10b981", 0.06),
                          },
                        }}
                      >
                        Verify
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      ) : (
        <Card
          sx={{
            bgcolor: "#1a2332",
            border: "1px solid",
            borderColor: alpha("#334155", 0.6),
            borderRadius: 2.5,
            textAlign: "center",
            py: 8,
          }}
        >
          <Language sx={{ fontSize: 48, color: "#818cf8", mb: 2 }} />
          <Typography
            variant="h6"
            sx={{ color: "#e2e8f0", fontWeight: 600, mb: 1 }}
          >
            No Websites Added
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b", mb: 3 }}>
            Add your first website to start monitoring.
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setOpenDialog(true)}
            sx={{
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Add First Website
          </Button>
        </Card>
      )}

      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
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
        <DialogTitle sx={{ color: "#e2e8f0", fontWeight: 600 }}>
          Add New Website
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Website Name"
            value={newWebsite.name}
            onChange={(e) =>
              setNewWebsite({ ...newWebsite, name: e.target.value })
            }
            sx={{
              mb: 2,
              mt: 1,
              "& .MuiOutlinedInput-root": {
                bgcolor: alpha("#0f172a", 0.5),
                borderRadius: 1.5,
                color: "#e2e8f0",
                "& fieldset": { borderColor: alpha("#334155", 0.5) },
                "&.Mui-focused fieldset": { borderColor: "#6366f1" },
              },
            }}
          />
          <TextField
            fullWidth
            label="URL"
            placeholder="https://example.com"
            value={newWebsite.url}
            onChange={(e) =>
              setNewWebsite({ ...newWebsite, url: e.target.value })
            }
            sx={{
              "& .MuiOutlinedInput-root": {
                bgcolor: alpha("#0f172a", 0.5),
                borderRadius: 1.5,
                color: "#e2e8f0",
                "& fieldset": { borderColor: alpha("#334155", 0.5) },
                "&.Mui-focused fieldset": { borderColor: "#6366f1" },
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setOpenDialog(false)}
            sx={{ color: "#64748b", textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleAdd}
            variant="contained"
            disabled={adding || !newWebsite.name || !newWebsite.url}
            sx={{
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            {adding ? "Adding..." : "Add Website"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
