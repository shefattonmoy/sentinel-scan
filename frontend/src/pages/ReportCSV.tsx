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
  TableChart,
  Download,
  HourglassEmpty,
  Security,
  Language,
  CalendarToday,
  ViewColumn,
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

export default function ReportCSV() {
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
        report_type: "csv",
      });
      if (response.data.download_url) {
        const url = `http://localhost:8000${response.data.download_url}`;
        window.open(url, "_blank");
        toast.success("CSV Report downloaded!");
      }
    } catch (error: any) {
      toast.error("Failed to generate CSV report");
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
        <ViewColumn sx={{ fontSize: 48, color: "#10b981", opacity: 0.5 }} />
        <LinearProgress
          sx={{
            width: 240,
            borderRadius: 4,
            height: 4,
            bgcolor: alpha("#10b981", 0.1),
            "& .MuiLinearProgress-bar": {
              background: "linear-gradient(90deg, #10b981, #059669)",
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
            "linear-gradient(135deg, rgba(16,185,129,0.15) 0%, rgba(5,150,105,0.05) 50%, transparent 100%)",
          borderBottom: "1px solid",
          borderColor: alpha("#10b981", 0.2),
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
              "linear-gradient(90deg, transparent, #10b981, #059669, #10b981, transparent)",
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
                color: "#34d399",
                border: "1px solid",
                borderColor: alpha("#10b981", 0.3),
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
                background: "linear-gradient(135deg, #10b981, #059669)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 8px 25px rgba(16,185,129,0.4)",
              }}
            >
              <TableChart sx={{ color: "white", fontSize: 26 }} />
            </Box>
            <Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 800,
                  fontSize: { xs: 24, md: 30 },
                  background: "linear-gradient(135deg, #d1fae5, #34d399)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                CSV Report
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: "#34d399", opacity: 0.7 }}
              >
                Spreadsheet-ready vulnerability data export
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
                "linear-gradient(180deg, rgba(16,185,129,0.08) 0%, transparent 100%)",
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
                  📋 Spreadsheet Export
                </Typography>
                <Typography variant="body2" sx={{ color: "#64748b" }}>
                  Tabular data for Excel, Google Sheets, and data analysis
                </Typography>
              </Box>
              <Button
                variant="contained"
                size="large"
                startIcon={generating ? <HourglassEmpty /> : <Download />}
                onClick={handleGenerateAndDownload}
                disabled={generating}
                sx={{
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  borderRadius: 1.5,
                  px: 4,
                  py: 1.2,
                  textTransform: "none",
                  fontWeight: 600,
                  boxShadow: "0 4px 20px rgba(16,185,129,0.4)",
                  "&:hover": { boxShadow: "0 8px 30px rgba(16,185,129,0.6)" },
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
              Columns Included
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 3 }}>
              {[
                "Module",
                "Severity",
                "Title",
                "Description",
                "Recommendation",
                "Evidence",
              ].map((col) => (
                <Chip
                  key={col}
                  label={col}
                  size="small"
                  sx={{
                    bgcolor: alpha("#10b981", 0.1),
                    color: "#34d399",
                    fontWeight: 500,
                    border: "1px solid",
                    borderColor: alpha("#10b981", 0.2),
                  }}
                />
              ))}
            </Box>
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
                  icon: "📊",
                  text: "Import into Microsoft Excel or Google Sheets",
                  color: "#10b981",
                },
                {
                  icon: "📈",
                  text: "Create pivot tables and charts",
                  color: "#10b981",
                },
                {
                  icon: "🔍",
                  text: "Filter and sort vulnerabilities by severity",
                  color: "#10b981",
                },
                {
                  icon: "👥",
                  text: "Share findings with non-technical stakeholders",
                  color: "#10b981",
                },
                {
                  icon: "📋",
                  text: "Track remediation progress over time",
                  color: "#10b981",
                },
                {
                  icon: "🤖",
                  text: "Bulk data processing with scripts",
                  color: "#10b981",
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
            🛡️ SentinelScan • CSV Report • {new Date().toLocaleDateString()}
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
