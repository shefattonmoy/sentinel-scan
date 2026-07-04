import React, { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  Chip,
  alpha,
  IconButton,
  Tooltip,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import {
  Security,
  Language,
  Assessment,
  Add as AddIcon,
  Refresh,
  ArrowForward,
  Shield,
  Radar,
  Speed,
  CheckCircle,
  Warning,
  Error,
  HourglassEmpty,
  Rocket,
  PlayCircle,
  CompareArrows,
} from "@mui/icons-material";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

interface DashboardStats {
  total_websites: number;
  active_scans: number;
  total_scans: number;
  average_score: number;
  recent_scans: any[];
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [trendData, setTrendData] = useState<any[]>([]);
  const [news, setNews] = useState<any[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
    fetchTrends();
    fetchNews();
  }, []);

  const fetchStats = async () => {
    try {
      setRefreshing(true);
      const response = await api.get("/scans/dashboard_stats/");
      setStats(response.data);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchTrends = async () => {
    try {
      const response = await api.get("/scans/score_trends/");
      setTrendData(response.data || []);
    } catch (error) {
      console.error("Failed to fetch trends:", error);
    }
  };

  const fetchNews = async () => {
    try {
      const response = await api.get("/scans/security_news/");
      setNews(response.data.news || []);
    } catch (error) {
      console.error("Failed to fetch news:", error);
    }
  };

  const getScoreDetails = (score: number) => {
    if (score >= 80)
      return { color: "#10b981", icon: CheckCircle, label: "Secure" };
    if (score >= 50)
      return { color: "#f59e0b", icon: Warning, label: "Moderate" };
    return { color: "#ef4444", icon: Error, label: "At Risk" };
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle sx={{ fontSize: 14, color: "#10b981" }} />;
      case "running":
        return <PlayCircle sx={{ fontSize: 14, color: "#60a5fa" }} />;
      case "failed":
        return <Error sx={{ fontSize: 14, color: "#ef4444" }} />;
      default:
        return <HourglassEmpty sx={{ fontSize: 14, color: "#6b7280" }} />;
    }
  };

  const statCards = [
    {
      title: "Websites",
      value: stats?.total_websites || 0,
      subtitle: "Monitored",
      icon: <Language />,
      gradient: "linear-gradient(135deg, #6366f1, #8b5cf6)",
      accent: "#818cf8",
    },
    {
      title: "Active",
      value: stats?.active_scans || 0,
      subtitle: "Scanning",
      icon: <Radar />,
      gradient: "linear-gradient(135deg, #ec4899, #f43f5e)",
      accent: "#fb7185",
    },
    {
      title: "Score",
      value: stats?.average_score ? `${Math.round(stats.average_score)}%` : "—",
      subtitle: "Average",
      icon: <Shield />,
      gradient: "linear-gradient(135deg, #06b6d4, #3b82f6)",
      accent: "#60a5fa",
    },
    {
      title: "Scans",
      value: stats?.total_scans || 0,
      subtitle: "Total",
      icon: <Speed />,
      gradient: "linear-gradient(135deg, #10b981, #34d399)",
      accent: "#6ee7b7",
    },
  ];

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "80vh",
          gap: 3,
        }}
      >
        <Security sx={{ fontSize: 48, color: "#818cf8", opacity: 0.5 }} />
        <LinearProgress
          sx={{
            width: 240,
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

  return (
    <Box>
      {/* ============ HEADER ============ */}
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
              fontSize: { xs: 26, md: 32 },
              background: "linear-gradient(135deg, #f1f5f9, #818cf8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Security Overview
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
            Real-time monitoring dashboard
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1.5 }}>
          <Tooltip title="Compare Scans">
            <IconButton
              onClick={() => navigate("/compare")}
              sx={{
                bgcolor: alpha("#6366f1", 0.06),
                border: "1px solid",
                borderColor: alpha("#6366f1", 0.12),
                "&:hover": { bgcolor: alpha("#6366f1", 0.12) },
              }}
            >
              <CompareArrows sx={{ color: "#94a3b8" }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Refresh">
            <IconButton
              onClick={fetchStats}
              disabled={refreshing}
              sx={{
                bgcolor: alpha("#6366f1", 0.06),
                border: "1px solid",
                borderColor: alpha("#6366f1", 0.12),
                "&:hover": { bgcolor: alpha("#6366f1", 0.12) },
              }}
            >
              <Refresh sx={{ color: "#94a3b8" }} />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate("/websites")}
            sx={{
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              borderRadius: 1.5,
              px: 3,
              textTransform: "none",
              fontWeight: 600,
              boxShadow: "0 4px 15px rgba(99,102,241,0.4)",
              "&:hover": { boxShadow: "0 8px 25px rgba(99,102,241,0.6)" },
            }}
          >
            New Scan
          </Button>
        </Box>
      </Box>

      {/* ============ STAT CARDS ============ */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {statCards.map((card, index) => (
          <Grid size={{ xs: 6, md: 3 }} key={index}>
            <Card
              sx={{
                bgcolor: "#1a2332",
                border: "1px solid",
                borderColor: alpha("#334155", 0.6),
                borderRadius: 2.5,
                position: "relative",
                overflow: "hidden",
                transition: "all 0.3s ease",
                "&:hover": {
                  borderColor: alpha(card.accent, 0.5),
                  transform: "translateY(-3px)",
                  boxShadow: `0 16px 40px ${alpha(card.accent, 0.15)}`,
                },
                "&::before": {
                  content: '""',
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                  background: card.gradient,
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <Box>
                    <Typography
                      variant="overline"
                      sx={{
                        color: "#64748b",
                        fontWeight: 600,
                        letterSpacing: 1,
                        fontSize: 10,
                      }}
                    >
                      {card.title}
                    </Typography>
                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 700,
                        color: "#f1f5f9",
                        mt: 0.5,
                        fontSize: 34,
                      }}
                    >
                      {card.value}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "#475569" }}>
                      {card.subtitle}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: alpha(card.accent, 0.1),
                      color: card.accent,
                      border: "1px solid",
                      borderColor: alpha(card.accent, 0.2),
                    }}
                  >
                    {card.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* ============ SCORE TRENDS CHART ============ */}
      {trendData.length > 0 && (
        <Card
          sx={{
            bgcolor: "#1a2332",
            border: "1px solid",
            borderColor: alpha("#334155", 0.6),
            borderRadius: 2.5,
            mb: 3,
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}
            >
              <Shield sx={{ color: "#818cf8" }} />
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, color: "#e2e8f0" }}
              >
                📈 Score Trends
              </Typography>
            </Box>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={trendData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={alpha("#334155", 0.5)}
                />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={12} />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    border: "1px solid #334155",
                    borderRadius: 8,
                  }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#818cf8"
                  strokeWidth={3}
                  dot={{ fill: "#818cf8", r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* ============ SECURITY NEWS ============ */}
      {news.length > 0 && (
        <Card
          sx={{
            bgcolor: "#1a2332",
            border: "1px solid",
            borderColor: alpha("#334155", 0.6),
            borderRadius: 2.5,
            mb: 3,
          }}
        >
          <CardContent sx={{ p: 3 }}>
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}
            >
              <Warning sx={{ color: "#f59e0b" }} />
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, color: "#e2e8f0" }}
              >
                📰 Security News
              </Typography>
              <Chip
                label="Latest CVEs"
                size="small"
                sx={{
                  bgcolor: alpha("#f59e0b", 0.15),
                  color: "#f59e0b",
                  fontWeight: 500,
                  fontSize: 10,
                }}
              />
            </Box>
            {news.slice(0, 5).map((item: any, i: number) => (
              <Box
                key={i}
                sx={{
                  p: 1.5,
                  mb: 1,
                  bgcolor: alpha("#f59e0b", 0.03),
                  borderRadius: 1.5,
                  border: "1px solid",
                  borderColor: alpha("#334155", 0.3),
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 0.5,
                  }}
                >
                  <Chip
                    label={item.id}
                    size="small"
                    sx={{
                      bgcolor: alpha("#ef4444", 0.15),
                      color: "#ef4444",
                      fontWeight: 600,
                      fontSize: 10,
                    }}
                  />
                  {item.cvss && (
                    <Typography
                      variant="caption"
                      sx={{
                        color: Number(item.cvss) >= 7 ? "#ef4444" : "#f59e0b",
                        fontWeight: 600,
                      }}
                    >
                      CVSS: {item.cvss}
                    </Typography>
                  )}
                </Box>
                <Typography
                  variant="body2"
                  sx={{ color: "#94a3b8", fontSize: 13 }}
                >
                  {item.summary}
                </Typography>
              </Box>
            ))}
          </CardContent>
        </Card>
      )}

      {/* ============ RECENT ACTIVITY ============ */}
      <Card
        sx={{
          bgcolor: "#1a2332",
          border: "1px solid",
          borderColor: alpha("#334155", 0.6),
          borderRadius: 2.5,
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
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Assessment sx={{ color: "#818cf8" }} />
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 600, color: "#e2e8f0" }}
            >
              Recent Activity
            </Typography>
            {stats && stats.recent_scans && stats.recent_scans.length > 0 && (
              <Chip
                label={stats.recent_scans.length}
                size="small"
                sx={{
                  bgcolor: alpha("#6366f1", 0.15),
                  color: "#818cf8",
                  fontWeight: 600,
                }}
              />
            )}
          </Box>
        </Box>
        <CardContent sx={{ p: 0 }}>
          {stats && stats.recent_scans && stats.recent_scans.length > 0 ? (
            stats.recent_scans.map((scan: any) => {
              const scoreDetails = scan.security_score
                ? getScoreDetails(scan.security_score)
                : null;
              const ScoreIcon = scoreDetails?.icon || Security;
              return (
                <Box
                  key={scan.id}
                  onClick={() => navigate(`/scans/${scan.id}`)}
                  sx={{
                    px: 2.5,
                    py: 2,
                    cursor: "pointer",
                    borderBottom: "1px solid",
                    borderColor: alpha("#334155", 0.3),
                    "&:hover": { bgcolor: alpha("#6366f1", 0.04) },
                    "&:last-child": { borderBottom: "none" },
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
                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                      <Language sx={{ color: "#818cf8" }} />
                      <Box>
                        <Typography
                          variant="body2"
                          sx={{ fontWeight: 600, color: "#e2e8f0" }}
                        >
                          {scan.website_name}
                        </Typography>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1.5,
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{ color: "#475569" }}
                          >
                            {scan.website_url}
                          </Typography>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 0.5,
                            }}
                          >
                            {getStatusIcon(scan.status)}
                            <Typography
                              variant="caption"
                              sx={{
                                color:
                                  scan.status === "completed"
                                    ? "#10b981"
                                    : "#60a5fa",
                                textTransform: "capitalize",
                              }}
                            >
                              {scan.status}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
                      {scan.security_score !== null && scoreDetails && (
                        <Box sx={{ textAlign: "right" }}>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 0.5,
                            }}
                          >
                            <ScoreIcon
                              sx={{ fontSize: 14, color: scoreDetails.color }}
                            />
                            <Typography
                              variant="h6"
                              sx={{
                                fontWeight: 700,
                                color: scoreDetails.color,
                                fontSize: 18,
                              }}
                            >
                              {scan.security_score}
                            </Typography>
                            <Typography
                              variant="caption"
                              sx={{ color: "#475569" }}
                            >
                              /100
                            </Typography>
                          </Box>
                          <Typography
                            variant="caption"
                            sx={{
                              color: scoreDetails.color,
                              fontWeight: 600,
                              fontSize: 10,
                              textTransform: "uppercase",
                            }}
                          >
                            {scoreDetails.label}
                          </Typography>
                        </Box>
                      )}
                      <Typography variant="caption" sx={{ color: "#475569" }}>
                        {new Date(scan.created_at).toLocaleDateString()}
                      </Typography>
                      <ArrowForward sx={{ color: "#334155", fontSize: 18 }} />
                    </Box>
                  </Box>
                </Box>
              );
            })
          ) : (
            <Box sx={{ textAlign: "center", py: 8, px: 3 }}>
              <Rocket sx={{ fontSize: 40, color: "#818cf8", mb: 2 }} />
              <Typography
                variant="h6"
                sx={{ color: "#e2e8f0", fontWeight: 600, mb: 1 }}
              >
                Ready to Secure Your Sites
              </Typography>
              <Typography variant="body2" sx={{ color: "#64748b", mb: 3 }}>
                Add your first website to start scanning.
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => navigate("/websites")}
                sx={{
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  borderRadius: 1.5,
                  textTransform: "none",
                  fontWeight: 600,
                }}
              >
                Add First Website
              </Button>
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
