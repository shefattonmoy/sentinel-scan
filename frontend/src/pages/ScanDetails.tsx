import React from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  alpha,
  Button,
  Tooltip,
  IconButton,
  Divider,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowBack,
  Download,
  PictureAsPdf,
  Code,
  TableChart,
  CheckCircle,
  Warning,
  Error,
  HourglassEmpty,
  Refresh,
  Language,
  CalendarToday,
  Timer,
  Speed,
  Share,
  Security,
  Timeline,
} from "@mui/icons-material";
import api from "../services/api";
import toast from "react-hot-toast";
import { keyframes } from "@mui/system";

const pulse = keyframes`0%, 100% { opacity: 1; } 50% { opacity: 0.3; }`;
const shimmer = keyframes`0% { background-position: -200% 0; } 100% { background-position: 200% 0; }`;

export default function ScanDetails() {
  const { scanId } = useParams<{ scanId: string }>();
  const navigate = useNavigate();
  const [downloading, setDownloading] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState(0);
  const [currentScanner, setCurrentScanner] = React.useState("");
  const [aiSummary, setAiSummary] = React.useState<string | null>(null);

  const {
    data: scan,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["scan", scanId],
    queryFn: () => api.get(`/scans/${scanId}/`).then((res) => res.data),
    refetchInterval: (query: any) => {
      if (
        query.state.data?.status === "running" ||
        query.state.data?.status === "pending"
      )
        return 5000;
      return false;
    },
  });

  React.useEffect(() => {
    if (scan?.status === "running") {
      const interval = setInterval(async () => {
        try {
          const response = await api.get(`/scans/${scanId}/progress/`);
          setProgress(response.data.progress || 0);
          setCurrentScanner(response.data.current_scanner || "");
          if (
            response.data.progress >= 100 ||
            response.data.status === "completed"
          ) {
            clearInterval(interval);
            refetch();
          }
        } catch (error) {}
      }, 1000);
      return () => clearInterval(interval);
    } else if (scan?.status === "completed") {
      setProgress(100);
      setCurrentScanner("");
    }
  }, [scan?.status, scanId]);

  React.useEffect(() => {
    if (scan?.status === "completed") {
      api
        .get(`/scans/${scanId}/ai_summary/`)
        .then((res) => setAiSummary(res.data.summary))
        .catch(() => {});
    }
  }, [scan?.status, scanId]);

  const handleDownload = async (type: string) => {
    setDownloading(type);
    try {
      const response = await api.post("/reports/generate/", {
        scan_id: scanId,
        report_type: type,
      });
      if (response.data.download_url) {
        window.open(
          `http://localhost:8000${response.data.download_url}`,
          "_blank",
        );
        toast.success(`${type.toUpperCase()} report downloaded!`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || "Failed to generate report");
    } finally {
      setDownloading(null);
    }
  };

  const handleShare = async () => {
    try {
      const response = await api.post(`/scans/${scanId}/share/`);
      await navigator.clipboard.writeText(response.data.share_url);
      toast.success("Share link copied to clipboard!");
    } catch (error) {
      toast.error("Failed to generate share link");
    }
  };

  const handleBadge = () => {
    const badgeUrl = `http://localhost:8000/api/scans/${scanId}/badge/`;
    navigator.clipboard.writeText(
      `<img src="${badgeUrl}" alt="SentinelScan Score" width="200" height="40" />`,
    );
    toast.success("Badge embed code copied! Paste on your website.");
  };

  if (isLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "60vh",
          gap: 3,
        }}
      >
        <HourglassEmpty sx={{ fontSize: 48, color: "#818cf8", opacity: 0.5 }} />
        <Typography variant="body1" color="text.secondary">
          Loading scan details...
        </Typography>
        <LinearProgress
          sx={{
            width: 300,
            borderRadius: 4,
            height: 4,
            bgcolor: alpha("#6366f1", 0.1),
            "& .MuiLinearProgress-bar": {
              background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
            },
          }}
        />
      </Box>
    );
  }

  if (!scan) {
    return (
      <Box sx={{ textAlign: "center", py: 12 }}>
        <Error sx={{ fontSize: 56, color: "#ef4444", mb: 2, opacity: 0.5 }} />
        <Typography
          variant="h5"
          sx={{ color: "#e2e8f0", fontWeight: 600, mb: 1 }}
        >
          Scan Not Found
        </Typography>
        <Button
          component={Link}
          to="/dashboard"
          startIcon={<ArrowBack />}
          variant="outlined"
          sx={{
            borderColor: "#818cf8",
            color: "#818cf8",
            borderRadius: 1.5,
            textTransform: "none",
          }}
        >
          Back to Dashboard
        </Button>
      </Box>
    );
  }

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      critical: "#ef4444",
      high: "#f97316",
      medium: "#eab308",
      low: "#3b82f6",
      info: "#6b7280",
    };
    return colors[severity] || "#6b7280";
  };

  const getSeverityIcon = (severity: string) => {
    const icons: Record<string, React.ReactNode> = {
      critical: <Error sx={{ fontSize: 16, color: "#ef4444" }} />,
      high: <Warning sx={{ fontSize: 16, color: "#f97316" }} />,
      medium: <Warning sx={{ fontSize: 16, color: "#eab308" }} />,
      low: <CheckCircle sx={{ fontSize: 16, color: "#3b82f6" }} />,
      info: <CheckCircle sx={{ fontSize: 16, color: "#6b7280" }} />,
    };
    return (
      icons[severity] || <CheckCircle sx={{ fontSize: 16, color: "#6b7280" }} />
    );
  };

  const getScoreGrade = (score: number) => {
    if (score >= 80)
      return { label: "Good", color: "#10b981", bg: alpha("#10b981", 0.1) };
    if (score >= 50)
      return { label: "Fair", color: "#f59e0b", bg: alpha("#f59e0b", 0.1) };
    return { label: "Poor", color: "#ef4444", bg: alpha("#ef4444", 0.1) };
  };

  const scoreGrade = scan.security_score
    ? getScoreGrade(scan.security_score)
    : null;

  const statCards = [
    {
      label: "Status",
      icon:
        scan.status === "completed" ? (
          <CheckCircle sx={{ fontSize: 16, color: "#10b981" }} />
        ) : scan.status === "running" ? (
          <HourglassEmpty sx={{ fontSize: 16, color: "#3b82f6" }} />
        ) : (
          <Error sx={{ fontSize: 16, color: "#ef4444" }} />
        ),
      value: (
        <Chip
          label={scan.status}
          size="small"
          sx={{
            bgcolor: alpha(
              scan.status === "completed"
                ? "#10b981"
                : scan.status === "failed"
                  ? "#ef4444"
                  : "#3b82f6",
              0.1,
            ),
            color:
              scan.status === "completed"
                ? "#10b981"
                : scan.status === "failed"
                  ? "#ef4444"
                  : "#3b82f6",
            fontWeight: 600,
            textTransform: "capitalize",
          }}
        />
      ),
    },
    {
      label: "Security Score",
      icon: (
        <Speed sx={{ fontSize: 16, color: scoreGrade?.color || "#6b7280" }} />
      ),
      value: (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography
            sx={{
              fontWeight: 700,
              color: scoreGrade?.color || "#e2e8f0",
              fontSize: 24,
            }}
          >
            {scan.security_score ?? "N/A"}
          </Typography>
          <Typography variant="caption" sx={{ color: "#475569" }}>
            /100
          </Typography>
          {scoreGrade && (
            <Chip
              label={scoreGrade.label}
              size="small"
              sx={{
                bgcolor: scoreGrade.bg,
                color: scoreGrade.color,
                fontWeight: 600,
                fontSize: 10,
                ml: 1,
              }}
            />
          )}
        </Box>
      ),
    },
    {
      label: "Scan Type",
      icon: <Language sx={{ fontSize: 16, color: "#818cf8" }} />,
      value: (
        <Chip
          label={scan.scan_type}
          size="small"
          variant="outlined"
          sx={{
            color: "#818cf8",
            borderColor: alpha("#818cf8", 0.4),
            textTransform: "capitalize",
          }}
        />
      ),
    },
    {
      label: "Duration",
      icon: <Timer sx={{ fontSize: 16, color: "#a78bfa" }} />,
      value: (
        <Typography sx={{ color: "#e2e8f0", fontWeight: 600 }}>
          {scan.duration ? `${scan.duration.toFixed(1)}s` : "N/A"}
        </Typography>
      ),
    },
  ];

  return (
    <Box>
      {/* ============ HEADER ============ */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          mb: 4,
          flexWrap: "wrap",
          gap: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <Tooltip title="Back to Dashboard">
            <IconButton
              component={Link}
              to="/dashboard"
              sx={{
                color: "#64748b",
                border: "1px solid",
                borderColor: alpha("#334155", 0.5),
                borderRadius: 1.5,
              }}
            >
              <ArrowBack />
            </IconButton>
          </Tooltip>
          <Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                fontSize: { xs: 24, md: 30 },
                background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Scan Details
            </Typography>
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 0.5 }}
            >
              <Typography
                variant="body2"
                sx={{ color: "#64748b", fontWeight: 500 }}
              >
                {scan.website_name}
              </Typography>
              <Box
                sx={{
                  width: 4,
                  height: 4,
                  borderRadius: "50%",
                  bgcolor: "#334155",
                }}
              />
              <Typography
                variant="body2"
                sx={{ color: "#475569", fontSize: 13 }}
              >
                {scan.website_url}
              </Typography>
            </Box>
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 1.5, mt: 0.5 }}
            >
              <CalendarToday sx={{ fontSize: 12, color: "#475569" }} />
              <Typography variant="caption" sx={{ color: "#475569" }}>
                {new Date(scan.created_at).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Typography>
            </Box>
          </Box>
        </Box>

        {/* ============ ACTION BUTTONS ============ */}
        <Box
          sx={{
            display: "flex",
            gap: 1,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <Tooltip title="Refresh">
            <IconButton
              onClick={() => refetch()}
              sx={{
                color: "#64748b",
                border: "1px solid",
                borderColor: alpha("#334155", 0.5),
                borderRadius: 1.5,
              }}
            >
              <Refresh sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
          <Divider
            orientation="vertical"
            flexItem
            sx={{ borderColor: alpha("#334155", 0.5) }}
          />
          <Button
            variant="outlined"
            size="small"
            startIcon={
              downloading === "pdf" ? (
                <HourglassEmpty sx={{ fontSize: 16 }} />
              ) : (
                <PictureAsPdf sx={{ fontSize: 16 }} />
              )
            }
            onClick={() => handleDownload("pdf")}
            disabled={downloading !== null}
            sx={{
              borderColor: alpha("#ef4444", 0.5),
              color: "#f87171",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 500,
              fontSize: 12,
              "&:hover": {
                borderColor: "#ef4444",
                bgcolor: alpha("#ef4444", 0.06),
              },
            }}
          >
            {downloading === "pdf" ? "..." : "PDF"}
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={
              downloading === "json" ? (
                <HourglassEmpty sx={{ fontSize: 16 }} />
              ) : (
                <Code sx={{ fontSize: 16 }} />
              )
            }
            onClick={() => handleDownload("json")}
            disabled={downloading !== null}
            sx={{
              borderColor: alpha("#f59e0b", 0.5),
              color: "#fbbf24",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 500,
              fontSize: 12,
              "&:hover": {
                borderColor: "#f59e0b",
                bgcolor: alpha("#f59e0b", 0.06),
              },
            }}
          >
            {downloading === "json" ? "..." : "JSON"}
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={
              downloading === "csv" ? (
                <HourglassEmpty sx={{ fontSize: 16 }} />
              ) : (
                <TableChart sx={{ fontSize: 16 }} />
              )
            }
            onClick={() => handleDownload("csv")}
            disabled={downloading !== null}
            sx={{
              borderColor: alpha("#10b981", 0.5),
              color: "#34d399",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 500,
              fontSize: 12,
              "&:hover": {
                borderColor: "#10b981",
                bgcolor: alpha("#10b981", 0.06),
              },
            }}
          >
            {downloading === "csv" ? "..." : "CSV"}
          </Button>
          <Divider
            orientation="vertical"
            flexItem
            sx={{ borderColor: alpha("#334155", 0.5) }}
          />
          <Button
            variant="outlined"
            size="small"
            startIcon={<Share sx={{ fontSize: 16 }} />}
            onClick={handleShare}
            sx={{
              borderColor: alpha("#8b5cf6", 0.5),
              color: "#a78bfa",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 500,
              fontSize: 12,
              "&:hover": {
                borderColor: "#8b5cf6",
                bgcolor: alpha("#8b5cf6", 0.06),
              },
            }}
          >
            Share
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Security sx={{ fontSize: 16 }} />}
            onClick={handleBadge}
            sx={{
              borderColor: alpha("#10b981", 0.5),
              color: "#34d399",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 500,
              fontSize: 12,
              "&:hover": {
                borderColor: "#10b981",
                bgcolor: alpha("#10b981", 0.06),
              },
            }}
          >
            Badge
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Timeline sx={{ fontSize: 16 }} />}
            onClick={() => navigate(`/scans/${scanId}/checklist`)}
            sx={{
              borderColor: alpha("#3b82f6", 0.5),
              color: "#60a5fa",
              borderRadius: 1.5,
              textTransform: "none",
              fontWeight: 500,
              fontSize: 12,
              "&:hover": {
                borderColor: "#3b82f6",
                bgcolor: alpha("#3b82f6", 0.06),
              },
            }}
          >
            Checklist
          </Button>
        </Box>
      </Box>

      {/* ============ PROGRESS CARD ============ */}
      {scan?.status === "running" && (
        <Card
          sx={{
            bgcolor: "#1a2332",
            border: "1px solid",
            borderColor: alpha("#3b82f6", 0.4),
            borderRadius: 2.5,
            mb: 3,
            overflow: "hidden",
          }}
        >
          <Box sx={{ p: 3 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    bgcolor: "#3b82f6",
                    animation: `${pulse} 1.5s ease-in-out infinite`,
                  }}
                />
                <Typography
                  variant="subtitle1"
                  sx={{ fontWeight: 600, color: "#e2e8f0" }}
                >
                  Scan in Progress
                </Typography>
              </Box>
              <Typography
                variant="body2"
                sx={{ color: "#60a5fa", fontWeight: 600 }}
              >
                {progress}%
              </Typography>
            </Box>
            <Box
              sx={{
                width: "100%",
                bgcolor: alpha("#3b82f6", 0.1),
                borderRadius: 2,
                height: 8,
                mb: 2,
              }}
            >
              <Box
                sx={{
                  width: `${progress}%`,
                  height: "100%",
                  borderRadius: 2,
                  background:
                    "linear-gradient(90deg, #3b82f6, #6366f1, #8b5cf6)",
                  backgroundSize: "200% 100%",
                  animation: `${shimmer} 2s linear infinite`,
                  transition: "width 0.5s ease",
                }}
              />
            </Box>
            {currentScanner && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                  p: 1.5,
                  bgcolor: alpha("#3b82f6", 0.05),
                  borderRadius: 1.5,
                }}
              >
                <Typography variant="caption" sx={{ color: "#64748b" }}>
                  Currently scanning:
                </Typography>
                <Chip
                  label={currentScanner}
                  size="small"
                  sx={{
                    bgcolor: alpha("#3b82f6", 0.1),
                    color: "#60a5fa",
                    fontWeight: 500,
                  }}
                />
              </Box>
            )}
          </Box>
        </Card>
      )}

      {/* ============ STAT CARDS ============ */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {statCards.map((item, i) => (
          <Grid size={{ xs: 6, md: 3 }} key={i}>
            <Card
              sx={{
                bgcolor: "#1a2332",
                border: "1px solid",
                borderColor: alpha("#334155", 0.6),
                borderRadius: 2.5,
                transition: "all 0.3s ease",
                "&:hover": {
                  borderColor: alpha("#6366f1", 0.3),
                  transform: "translateY(-2px)",
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    mb: 1.5,
                  }}
                >
                  {item.icon}
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#64748b",
                      textTransform: "uppercase",
                      letterSpacing: 1,
                      fontSize: 10,
                    }}
                  >
                    {item.label}
                  </Typography>
                </Box>
                {item.value}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* ============ SECURITY BADGES ============ */}
      {scan?.badges && scan.badges.length > 0 && (
        <Card
          sx={{
            bgcolor: "#1a2332",
            border: "1px solid",
            borderColor: alpha("#334155", 0.6),
            borderRadius: 2.5,
            mb: 3,
            overflow: "hidden",
          }}
        >
          <CardContent sx={{ p: 2.5 }}>
            <Typography
              variant="subtitle2"
              sx={{
                color: "#94a3b8",
                mb: 2,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: 1,
                fontSize: 11,
              }}
            >
              🏆 Security Badges
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
              {scan.badges.map((badge: any, i: number) => (
                <Tooltip key={i} title={badge.description}>
                  <Chip
                    label={`${badge.emoji} ${badge.name}`}
                    size="small"
                    sx={{
                      bgcolor: alpha(badge.color, 0.1),
                      color: badge.color,
                      fontWeight: 600,
                      fontSize: 12,
                      border: "1px solid",
                      borderColor: alpha(badge.color, 0.2),
                      py: 0.5,
                    }}
                  />
                </Tooltip>
              ))}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* ============ AI SUMMARY ============ */}
      {aiSummary && (
        <Card
          sx={{
            bgcolor: "#1a2332",
            border: "1px solid",
            borderColor: alpha("#8b5cf6", 0.4),
            borderRadius: 2.5,
            mb: 3,
            overflow: "hidden",
          }}
        >
          <Box
            sx={{
              p: 2.5,
              borderBottom: "1px solid",
              borderColor: alpha("#334155", 0.4),
              background:
                "linear-gradient(180deg, rgba(139,92,246,0.08) 0%, transparent 100%)",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: 1,
                  bgcolor: alpha("#8b5cf6", 0.15),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography sx={{ fontSize: 16 }}>🤖</Typography>
              </Box>
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 600, color: "#e2e8f0" }}
              >
              Security Summary
              </Typography>
              <Chip
                label="AI Generated"
                size="small"
                sx={{
                  bgcolor: alpha("#8b5cf6", 0.15),
                  color: "#a78bfa",
                  fontWeight: 500,
                  fontSize: 10,
                }}
              />
            </Box>
          </Box>
          <CardContent sx={{ p: 2.5 }}>
            <Typography
              variant="body2"
              sx={{
                color: "#cbd5e1",
                lineHeight: 1.8,
                fontSize: 14,
                fontStyle: "italic",
              }}
            >
              "{aiSummary}"
            </Typography>
          </CardContent>
        </Card>
      )}

      {/* ============ FINDINGS ============ */}
      <Card
        sx={{
          bgcolor: "#1a2332",
          border: "1px solid",
          borderColor: alpha("#334155", 0.6),
          borderRadius: 2.5,
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            p: 2.5,
            borderBottom: "1px solid",
            borderColor: alpha("#334155", 0.4),
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                bgcolor: alpha("#ef4444", 0.1),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Error sx={{ color: "#ef4444", fontSize: 18 }} />
            </Box>
            <Box>
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 600, color: "#e2e8f0" }}
              >
                Findings
              </Typography>
              <Typography variant="caption" sx={{ color: "#64748b" }}>
                {scan.vulnerability_summary?.total || 0} vulnerabilities
                detected
              </Typography>
            </Box>
          </Box>
          {scan.vulnerability_summary && (
            <Box sx={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
              {Object.entries(scan.vulnerability_summary)
                .filter(([k]) => k !== "total")
                .map(([severity, count]: [string, any]) => (
                  <Box key={severity} sx={{ textAlign: "center" }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                        mb: 0.3,
                      }}
                    >
                      {getSeverityIcon(severity)}
                      <Typography
                        sx={{
                          fontSize: 20,
                          fontWeight: 700,
                          color: getSeverityColor(severity),
                        }}
                      >
                        {count}
                      </Typography>
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        color: getSeverityColor(severity),
                        textTransform: "capitalize",
                        fontSize: 10,
                        fontWeight: 500,
                      }}
                    >
                      {severity}
                    </Typography>
                  </Box>
                ))}
            </Box>
          )}
        </Box>
        <CardContent sx={{ p: 0 }}>
          {scan.vulnerabilities && scan.vulnerabilities.length > 0 ? (
            scan.vulnerabilities.map((v: any) => (
              <Box
                key={v.id}
                sx={{
                  px: 2.5,
                  py: 2,
                  borderBottom: "1px solid",
                  borderColor: alpha("#334155", 0.3),
                  borderLeft: "4px solid",
                  borderLeftColor: getSeverityColor(v.severity),
                  "&:hover": { bgcolor: alpha("#6366f1", 0.03) },
                  "&:last-child": { borderBottom: "none" },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 2,
                    flexWrap: "wrap",
                  }}
                >
                  <Box sx={{ flex: 1 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        mb: 0.5,
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        sx={{ color: "#e2e8f0", fontWeight: 600, fontSize: 14 }}
                      >
                        {v.title}
                      </Typography>
                      <Chip
                        label={v.module}
                        size="small"
                        sx={{
                          bgcolor: alpha("#6366f1", 0.1),
                          color: "#818cf8",
                          fontWeight: 500,
                          fontSize: 10,
                          height: 20,
                        }}
                      />
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{ color: "#94a3b8", mb: 1, fontSize: 13 }}
                    >
                      {v.description}
                    </Typography>
                    {v.evidence && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: "#475569",
                          display: "block",
                          mb: 1,
                          bgcolor: alpha("#0f172a", 0.5),
                          p: 1,
                          borderRadius: 1,
                          fontFamily: "monospace",
                          fontSize: 11,
                        }}
                      >
                        Evidence: {v.evidence}
                      </Typography>
                    )}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Box
                        sx={{
                          width: 20,
                          height: 20,
                          borderRadius: "50%",
                          bgcolor: alpha("#10b981", 0.15),
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <CheckCircle sx={{ color: "#10b981", fontSize: 12 }} />
                      </Box>
                      <Typography
                        variant="caption"
                        sx={{ color: "#10b981", fontSize: 12, fontWeight: 500 }}
                      >
                        {v.recommendation}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={v.severity}
                    size="small"
                    icon={getSeverityIcon(v.severity) as any}
                    sx={{
                      bgcolor: alpha(getSeverityColor(v.severity), 0.1),
                      color: getSeverityColor(v.severity),
                      fontWeight: 600,
                      fontSize: 11,
                      height: 24,
                      border: "1px solid",
                      borderColor: alpha(getSeverityColor(v.severity), 0.2),
                      flexShrink: 0,
                    }}
                  />
                </Box>
              </Box>
            ))
          ) : (
            <Box sx={{ textAlign: "center", py: 8, px: 3 }}>
              <CheckCircle
                sx={{ fontSize: 48, color: "#10b981", mb: 2, opacity: 0.5 }}
              />
              <Typography
                variant="h6"
                sx={{ color: "#e2e8f0", fontWeight: 600, mb: 1 }}
              >
                {scan.status === "running"
                  ? "Scan In Progress..."
                  : "No Vulnerabilities Found!"}
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: "#64748b", maxWidth: 400, mx: "auto" }}
              >
                {scan.status === "running"
                  ? "The scan is running. Results will appear here once completed."
                  : "Excellent! No security issues were detected."}
              </Typography>
              {scan.status === "running" && (
                <LinearProgress
                  sx={{
                    width: 200,
                    mx: "auto",
                    mt: 3,
                    borderRadius: 4,
                    height: 4,
                    bgcolor: alpha("#6366f1", 0.1),
                    "& .MuiLinearProgress-bar": {
                      background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
                    },
                  }}
                />
              )}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
