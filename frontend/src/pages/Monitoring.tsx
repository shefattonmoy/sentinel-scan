// frontend/src/pages/Monitoring.tsx
import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  alpha,
  Grid,
  LinearProgress,
} from "@mui/material";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import {
  BarChart as BarChartIcon,
  Speed,
  Security,
  Assessment,
  BugReport,
  Language,
  TrendingUp,
  TrendingDown,
} from "@mui/icons-material";
import api from "../services/api";

const SEVERITY_COLORS = ["#ef4444", "#f97316", "#eab308", "#3b82f6", "#6b7280"];

export default function Monitoring() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const response = await api.get("/monitoring/metrics/");
      setData(response.data);
    } catch (error) {
      console.error("Failed to fetch metrics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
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
        <BarChartIcon sx={{ fontSize: 48, color: "#818cf8", opacity: 0.5 }} />
        <LinearProgress sx={{ width: 300, borderRadius: 4, height: 4 }} />
      </Box>
    );
  }

  const { overview, charts, severity_distribution } = data;

  const statCards = [
    {
      title: "Total Scans",
      value: overview.total_scans,
      subtitle: `${overview.scans_24h} in last 24h`,
      icon: <Assessment />,
      color: "#818cf8",
      bg: alpha("#818cf8", 0.1),
    },
    {
      title: "Avg Score",
      value: `${overview.avg_score}%`,
      subtitle: "Security Score",
      icon: <Speed />,
      color: "#10b981",
      bg: alpha("#10b981", 0.1),
    },
    {
      title: "Vulnerabilities",
      value: overview.total_vulnerabilities,
      subtitle: `${overview.critical_count} critical`,
      icon: <BugReport />,
      color: "#ef4444",
      bg: alpha("#ef4444", 0.1),
    },
    {
      title: "Websites",
      value: overview.total_websites,
      subtitle: `${overview.verified_websites} verified`,
      icon: <Language />,
      color: "#a78bfa",
      bg: alpha("#a78bfa", 0.1),
    },
  ];

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 4 }}>
        <BarChartIcon sx={{ color: "#818cf8", fontSize: 28 }} />
        <Typography
          variant="h4"
          sx={{
            fontWeight: 800,
            background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Monitoring Dashboard
        </Typography>
      </Box>

      {/* Stat Cards */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {statCards.map((card, i) => (
          <Grid size={{ xs: 6, md: 3 }} key={i}>
            <Card
              sx={{
                bgcolor: "#1a2332",
                border: "1px solid",
                borderColor: alpha("#334155", 0.6),
                borderRadius: 2.5,
                transition: "all 0.3s ease",
                "&:hover": {
                  transform: "translateY(-3px)",
                  boxShadow: `0 12px 30px ${alpha(card.color, 0.15)}`,
                },
              }}
            >
              <CardContent sx={{ p: 2.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 1,
                  }}
                >
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: card.bg,
                      color: card.color,
                    }}
                  >
                    {card.icon}
                  </Box>
                </Box>
                <Typography
                  variant="h4"
                  sx={{ fontWeight: 700, color: "#e2e8f0" }}
                >
                  {card.value}
                </Typography>
                <Typography variant="caption" sx={{ color: "#64748b" }}>
                  {card.subtitle}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Charts Row 1 */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {/* Scan Frequency */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, color: "#e2e8f0", mb: 3 }}
              >
                📊 Scan Frequency (7 Days)
              </Typography>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={charts.scan_frequency}>
                  <defs>
                    <linearGradient
                      id="scanGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={alpha("#334155", 0.5)}
                  />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: 8,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#818cf8"
                    fill="url(#scanGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Vulnerability Trend */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, color: "#e2e8f0", mb: 3 }}
              >
                📈 Vulnerability Trend (7 Days)
              </Typography>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={charts.vuln_trend}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={alpha("#334155", 0.5)}
                  />
                  <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: 8,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ fill: "#ef4444", r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts Row 2 */}
      <Grid container spacing={2.5}>
        {/* Severity Distribution */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, color: "#e2e8f0", mb: 3 }}
              >
                🎯 Severity Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={severity_distribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={50}
                  >
                    {severity_distribution.map((entry: any, index: number) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: 8,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 1.5,
                  flexWrap: "wrap",
                  mt: 1,
                }}
              >
                {severity_distribution.map((item: any, i: number) => (
                  <Box
                    key={i}
                    sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
                  >
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        bgcolor: item.color,
                      }}
                    />
                    <Typography variant="caption" sx={{ color: "#94a3b8" }}>
                      {item.name}: {item.value}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Top Vulnerable Websites */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, color: "#e2e8f0", mb: 3 }}
              >
                🔍 Top Vulnerable Websites
              </Typography>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={charts.top_websites} layout="vertical">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={alpha("#334155", 0.5)}
                  />
                  <XAxis type="number" stroke="#64748b" fontSize={12} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#64748b"
                    fontSize={11}
                    width={100}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: 8,
                    }}
                  />
                  <Bar
                    dataKey="vulnerabilities"
                    fill="#818cf8"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Module Breakdown */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: 600, color: "#e2e8f0", mb: 3 }}
              >
                🛡️ Module Breakdown
              </Typography>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={charts.module_breakdown} layout="vertical">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={alpha("#334155", 0.5)}
                  />
                  <XAxis type="number" stroke="#64748b" fontSize={12} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    stroke="#64748b"
                    fontSize={11}
                    width={100}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      border: "1px solid #334155",
                      borderRadius: 8,
                    }}
                  />
                  <Bar dataKey="count" fill="#a78bfa" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
