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
  PictureAsPdf,
  Download,
  HourglassEmpty,
  Security,
  Language,
  CalendarToday,
  Speed,
  CheckCircle,
  Warning,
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

export default function ReportPDF() {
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
        report_type: "pdf",
      });
      if (response.data.download_url) {
        const url = `http://localhost:8000${response.data.download_url}`;
        window.open(url, "_blank");
        toast.success("PDF Report downloaded!");
      }
    } catch (error: any) {
      toast.error("Failed to generate PDF report");
    } finally {
      setGenerating(false);
    }
  };

  if (isLoading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "80vh",
          bgcolor: "#0f172a",
        }}
      >
        <LinearProgress sx={{ width: 300, borderRadius: 4, height: 4 }} />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#0f172a",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ========== HEADER ========== */}
      <Box
        sx={{
          background:
            "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
          backgroundSize: "200% 200%",
          animation: `${gradientShift} 8s ease infinite`,
          borderBottom: "1px solid",
          borderColor: alpha("#ef4444", 0.25),
          py: 3,
          px: 3,
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top gradient line */}
        <Box
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 2,
            background:
              "linear-gradient(90deg, transparent, #ef4444, #dc2626, #ef4444, transparent)",
            backgroundSize: "200% 100%",
            animation: `${gradientShift} 3s ease infinite`,
          }}
        />

        {/* Background glow */}
        <Box
          sx={{
            position: "absolute",
            top: -100,
            right: -100,
            width: 300,
            height: 300,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(239,68,68,0.1), transparent 70%)",
            filter: "blur(40px)",
            pointerEvents: "none",
          }}
        />

        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            {/* Logo + Title */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 2,
                animation: `${slideUp} 0.5s ease-out`,
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 1.5,
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 15px rgba(99, 102, 241, 0.4)",
                }}
              >
                <Security sx={{ color: "white", fontSize: 22 }} />
              </Box>
              <Box>
                <Typography
                  sx={{
                    fontWeight: 800,
                    fontSize: 20,
                    color: "#e2e8f0",
                    letterSpacing: -0.5,
                  }}
                >
                  Sentinel
                  <Box component="span" sx={{ color: "#818cf8" }}>
                    Scan
                  </Box>
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: "#64748b", fontSize: 11 }}
                >
                  Security Vulnerability Scanner
                </Typography>
              </Box>
            </Box>

            {/* Report type badge */}
            <Chip
              icon={
                <PictureAsPdf
                  sx={{ color: "#f87171 !important", fontSize: 16 }}
                />
              }
              label="PDF Report"
              sx={{
                bgcolor: alpha("#ef4444", 0.1),
                color: "#f87171",
                fontWeight: 600,
                border: "1px solid",
                borderColor: alpha("#ef4444", 0.25),
                px: 1,
                animation: `${slideUp} 0.7s ease-out`,
              }}
            />
          </Box>
        </Container>
      </Box>

      {/* ========== MAIN CONTENT ========== */}
      <Box sx={{ flex: 1, py: 4 }}>
        <Container maxWidth="lg">
          <Box sx={{ animation: `${slideUp} 0.6s ease-out` }}>
            {/* Back button + Page title */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 4 }}>
              <IconButton
                onClick={() => navigate(`/scans/${scanId}`)}
                sx={{
                  color: "#f87171",
                  border: "1px solid",
                  borderColor: alpha("#ef4444", 0.3),
                  borderRadius: 1.5,
                  "&:hover": { bgcolor: alpha("#ef4444", 0.08) },
                }}
              >
                <ArrowBack />
              </IconButton>
              <Box>
                <Typography
                  variant="h5"
                  sx={{ fontWeight: 700, color: "#e2e8f0" }}
                >
                  Generate PDF Report
                </Typography>
                <Typography variant="body2" sx={{ color: "#64748b" }}>
                  Professional security assessment document
                </Typography>
              </Box>
            </Box>

            {/* Main Card */}
            <Card
              sx={{
                bgcolor: "#1a2332",
                border: "1px solid",
                borderColor: alpha("#334155", 0.6),
                borderRadius: 2.5,
                overflow: "hidden",
              }}
            >
              {/* Card Header */}
              <Box
                sx={{
                  p: 3,
                  borderBottom: "1px solid",
                  borderColor: alpha("#334155", 0.4),
                  background:
                    "linear-gradient(180deg, rgba(239,68,68,0.06) 0%, transparent 100%)",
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
                    📄 Security Scan Report
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#64748b" }}>
                    Complete vulnerability assessment with recommendations
                  </Typography>
                </Box>
                <Button
                  variant="contained"
                  size="large"
                  startIcon={generating ? <HourglassEmpty /> : <Download />}
                  onClick={handleGenerateAndDownload}
                  disabled={generating}
                  sx={{
                    background: "linear-gradient(135deg, #ef4444, #dc2626)",
                    backgroundSize: "200% 200%",
                    animation: `${gradientShift} 4s ease infinite`,
                    borderRadius: 1.5,
                    px: 4,
                    py: 1.2,
                    textTransform: "none",
                    fontWeight: 600,
                    boxShadow: "0 4px 20px rgba(239,68,68,0.4)",
                    "&:hover": {
                      boxShadow: "0 8px 30px rgba(239,68,68,0.6)",
                      transform: "translateY(-1px)",
                    },
                  }}
                >
                  {generating ? "Generating..." : "Generate & Download"}
                </Button>
              </Box>

              {/* Card Body */}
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
                  What's Included
                </Typography>
                <Grid container spacing={2}>
                  {[
                    {
                      icon: <Security sx={{ color: "#818cf8" }} />,
                      text: "Executive Summary",
                    },
                    {
                      icon: <Warning sx={{ color: "#f59e0b" }} />,
                      text: "Vulnerability Listings",
                    },
                    {
                      icon: <CheckCircle sx={{ color: "#10b981" }} />,
                      text: "Recommendations",
                    },
                    {
                      icon: <Speed sx={{ color: "#a78bfa" }} />,
                      text: "Security Score",
                    },
                    {
                      icon: <CalendarToday sx={{ color: "#60a5fa" }} />,
                      text: "Scan Metadata",
                    },
                    {
                      icon: <Language sx={{ color: "#34d399" }} />,
                      text: "Website Info",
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
                          bgcolor: alpha("#6366f1", 0.04),
                          border: "1px solid",
                          borderColor: alpha("#334155", 0.3),
                        }}
                      >
                        {item.icon}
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

                {/* Scan Info */}
                {scan && (
                  <Box
                    sx={{
                      mt: 3,
                      p: 2,
                      borderRadius: 1.5,
                      bgcolor: alpha("#0f172a", 0.5),
                      border: "1px solid",
                      borderColor: alpha("#334155", 0.3),
                    }}
                  >
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                      <Box>
                        <Typography variant="caption" sx={{ color: "#64748b" }}>
                          Website
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ color: "#e2e8f0", fontWeight: 600 }}
                        >
                          {scan.website_name}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" sx={{ color: "#64748b" }}>
                          Score
                        </Typography>
                        <Chip
                          label={`${scan.security_score}/100`}
                          size="small"
                          sx={{
                            bgcolor: alpha("#ef4444", 0.1),
                            color: "#ef4444",
                            fontWeight: 700,
                          }}
                        />
                      </Box>
                      <Box>
                        <Typography variant="caption" sx={{ color: "#64748b" }}>
                          Issues
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ color: "#e2e8f0", fontWeight: 600 }}
                        >
                          {scan.vulnerability_summary?.total || 0}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Box>
        </Container>
      </Box>

      {/* ========== FOOTER ========== */}
      <Box
        sx={{
          background:
            "linear-gradient(180deg, transparent 0%, rgba(15,23,42,0.8) 50%, #0f172a 100%)",
          borderTop: "1px solid",
          borderColor: alpha("#334155", 0.4),
          py: 3,
          px: 3,
        }}
      >
        {/* Bottom gradient line */}
        <Box
          sx={{
            height: 2,
            background:
              "linear-gradient(90deg, transparent, #6366f1, #8b5cf6, #6366f1, transparent)",
            backgroundSize: "200% 100%",
            animation: `${gradientShift} 3s ease infinite`,
            mb: 2,
          }}
        />
        <Container maxWidth="lg">
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 2,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Security sx={{ color: "#818cf8", fontSize: 16 }} />
              <Typography variant="caption" sx={{ color: "#64748b" }}>
                SentinelScan v1.0
              </Typography>
            </Box>
            <Typography variant="caption" sx={{ color: "#475569" }}>
              Generated on{" "}
              {new Date().toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </Typography>
            <Typography variant="caption" sx={{ color: "#475569" }}>
              Confidential Security Report
            </Typography>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
