import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  LinearProgress,
  alpha,
  Chip,
  IconButton,
  Container,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowBack,
  Code,
  Download,
  HourglassEmpty,
  DataObject,
  Security,
  Language,
  CalendarToday,
  Api,
  Storage,
} from "@mui/icons-material";
import api from "../services/api";
import toast from "react-hot-toast";
import { keyframes } from "@mui/system";

const gradientShift = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

const slideUp = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;

export default function ReportJSON() {
  const { scanId } = useParams<{ scanId: string }>();
  const navigate = useNavigate();
  const [generating, setGenerating] = useState(false);

  const { data: scan, isLoading } = useQuery({
    queryKey: ["scan", scanId],
    queryFn: () => api.get(`/scans/${scanId}/`).then((res) => res.data),
  });

  const handleGenerateAndDownload = async () => {
    setGenerating(true);
    try {
      const response = await api.post("/reports/generate/", {
        scan_id: scanId,
        report_type: "json",
      });
      if (response.data.download_url) {
        const url = `http://localhost:8000${response.data.download_url}`;
        window.open(url, "_blank");
        toast.success("JSON Report downloaded!");
      }
    } catch (error: any) {
      toast.error("Failed to generate JSON report");
    } finally {
      setGenerating(false);
    }
  };

  if (isLoading) {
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
        <DataObject sx={{ fontSize: 48, color: "#f59e0b", opacity: 0.5 }} />
        <LinearProgress
          sx={{
            width: 240,
            borderRadius: 4,
            height: 4,
            bgcolor: alpha("#f59e0b", 0.1),
            "& .MuiLinearProgress-bar": {
              background: "linear-gradient(90deg, #f59e0b, #d97706)",
            },
          }}
        />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        background:
          "linear-gradient(180deg, #0f172a 0%, #1a1a2e 30%, #16213e 60%, #0f172a 100%)",
        backgroundSize: "400% 400%",
        animation: `${gradientShift} 15s ease infinite`,
      }}
    >
      {/* Header */}
      <Box
        sx={{
          background:
            "linear-gradient(135deg, rgba(245,158,11,0.15) 0%, rgba(217,119,6,0.05) 50%, transparent 100%)",
          borderBottom: "1px solid",
          borderColor: alpha("#f59e0b", 0.2),
          py: 4,
          px: 3,
          "&::before": {
            content: '""',
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 2,
            background:
              "linear-gradient(90deg, transparent, #f59e0b, #d97706, #f59e0b, transparent)",
            backgroundSize: "200% 100%",
            animation: `${gradientShift} 3s ease infinite`,
          },
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              animation: `${slideUp} 0.6s ease-out`,
            }}
          >
            <IconButton
              onClick={() => navigate(`/scans/${scanId}`)}
              sx={{
                color: "#fbbf24",
                border: "1px solid",
                borderColor: alpha("#f59e0b", 0.3),
                borderRadius: 1.5,
              }}
            >
              <ArrowBack />
            </IconButton>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2,
                background: "linear-gradient(135deg, #f59e0b, #d97706)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 25px rgba(245,158,11,0.4)",
              }}
            >
              <Code sx={{ color: "white", fontSize: 26 }} />
            </Box>
            <Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: 24, md: 30 },
                  background: "linear-gradient(135deg, #fef3c7, #fbbf24)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                JSON Report
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: "#fbbf24", opacity: 0.7 }}
              >
                Machine-readable structured data export
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      <Container
        maxWidth="lg"
        sx={{ py: 4, animation: `${slideUp} 0.8s ease-out` }}
      >
        <Card
          sx={{
            bgcolor: alpha("#1e293b", 0.9),
            backdropFilter: "blur(20px)",
            border: "1px solid",
            borderColor: alpha("#334155", 0.6),
            borderRadius: 2.5,
            mb: 3,
          }}
        >
          <Box
            sx={{
              p: 3,
              borderBottom: "1px solid",
              borderColor: alpha("#334155", 0.4),
              background:
                "linear-gradient(180deg, rgba(245,158,11,0.08) 0%, transparent 100%)",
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
                <Typography
                  variant="h6"
                  sx={{ fontWeight: 700, color: "#e2e8f0" }}
                >
                  📊 Structured Data Export
                </Typography>
                <Typography variant="body2" sx={{ color: "#64748b" }}>
                  Complete scan results in JSON format for API integration
                </Typography>
              </Box>
              <Button
                variant="contained"
                size="large"
                startIcon={generating ? <HourglassEmpty /> : <Download />}
                onClick={handleGenerateAndDownload}
                disabled={generating}
                sx={{
                  background: "linear-gradient(135deg, #f59e0b, #d97706)",
                  borderRadius: 1.5,
                  px: 4,
                  py: 1.2,
                  textTransform: "none",
                  fontWeight: 600,
                  boxShadow: "0 4px 20px rgba(245,158,11,0.4)",
                  "&:hover": { boxShadow: "0 8px 30px rgba(245,158,11,0.6)" },
                }}
              >
                {generating ? "Generating..." : "Generate & Download"}
              </Button>
            </Box>
          </Box>
          <CardContent sx={{ p: 3 }}>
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
              Use Cases
            </Typography>
            <Grid container spacing={2}>
              {[
                {
                  icon: "🔗",
                  text: "API integration with existing security tools",
                  color: "#f59e0b",
                },
                {
                  icon: "📈",
                  text: "Custom dashboards and data visualization",
                  color: "#f59e0b",
                },
                {
                  icon: "🤖",
                  text: "Automated security compliance reporting",
                  color: "#f59e0b",
                },
                {
                  icon: "📊",
                  text: "Data analysis with Python, R, or Excel",
                  color: "#f59e0b",
                },
                {
                  icon: "🔄",
                  text: "Import into SIEM or monitoring systems",
                  color: "#f59e0b",
                },
                {
                  icon: "💾",
                  text: "Backup and historical data archival",
                  color: "#f59e0b",
                },
              ].map((item, i) => (
                <Grid size={{ xs: 12, sm: 6 }} key={i}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.5,
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: alpha(item.color, 0.05),
                      border: "1px solid",
                      borderColor: alpha(item.color, 0.1),
                    }}
                  >
                    <Typography sx={{ fontSize: 18 }}>{item.icon}</Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#cbd5e1", fontSize: 13 }}
                    >
                      {item.text}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>

        {/* Footer */}
        <Box
          sx={{
            textAlign: "center",
            mt: 4,
            py: 3,
            borderTop: "1px solid",
            borderColor: alpha("#334155", 0.3),
          }}
        >
          <Typography variant="caption" sx={{ color: "#475569" }}>
            🛡️ SentinelScan • JSON Report • {new Date().toLocaleDateString()}
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
