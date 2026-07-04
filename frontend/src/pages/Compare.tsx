import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  alpha,
  Chip,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  LinearProgress,
} from "@mui/material";
import {
  ArrowBack,
  CompareArrows,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Warning,
  Error,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../services/api";

export default function Compare() {
  const navigate = useNavigate();
  const [scan1Id, setScan1Id] = useState("");
  const [scan2Id, setScan2Id] = useState("");

  const { data: scansList, isLoading } = useQuery({
    queryKey: ["scans-list"],
    queryFn: () => api.get("/scans/").then((r) => r.data),
  });

  const scans = Array.isArray(scansList) ? scansList : scansList?.results || [];

  const {
    data: comparison,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["compare", scan1Id, scan2Id],
    queryFn: () =>
      api
        .get(`/scans/compare/?scan_id_1=${scan1Id}&scan_id_2=${scan2Id}`)
        .then((r) => r.data),
    enabled: !!scan1Id && !!scan2Id,
  });

  const getSeverityColor = (s: string) => {
    const c: Record<string, string> = {
      critical: "#ef4444",
      high: "#f97316",
      medium: "#eab308",
      low: "#3b82f6",
      info: "#6b7280",
    };
    return c[s] || "#6b7280";
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 4 }}>
        <IconButton
          onClick={() => navigate("/dashboard")}
          sx={{
            color: "#64748b",
            border: "1px solid",
            borderColor: alpha("#334155", 0.5),
            borderRadius: 1.5,
          }}
        >
          <ArrowBack />
        </IconButton>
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
            Compare Scans
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b", mt: 0.5 }}>
            See what changed between two scans
          </Typography>
        </Box>
      </Box>

      {isLoading ? (
        <LinearProgress
          sx={{ width: 300, borderRadius: 4, height: 4, mx: "auto", mt: 10 }}
        />
      ) : (
        <>
          <Card
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.6),
              borderRadius: 2.5,
              p: 3,
              mb: 3,
            }}
          >
            <Box
              sx={{
                display: "flex",
                gap: 2,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <FormControl size="small" sx={{ minWidth: 250 }}>
                <InputLabel sx={{ color: "#64748b" }}>
                  Scan 1 (Older)
                </InputLabel>
                <Select
                  value={scan1Id}
                  onChange={(e) => setScan1Id(e.target.value)}
                  sx={{
                    color: "#e2e8f0",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: alpha("#334155", 0.5),
                    },
                    "& .MuiSvgIcon-root": { color: "#64748b" },
                  }}
                >
                  {scans.map((s: any) => (
                    <MenuItem key={s.id} value={s.id}>
                      {s.website_name} - {s.security_score}/100 (
                      {new Date(s.created_at).toLocaleDateString()})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <CompareArrows sx={{ color: "#818cf8", fontSize: 28 }} />
              <FormControl size="small" sx={{ minWidth: 250 }}>
                <InputLabel sx={{ color: "#64748b" }}>
                  Scan 2 (Newer)
                </InputLabel>
                <Select
                  value={scan2Id}
                  onChange={(e) => setScan2Id(e.target.value)}
                  sx={{
                    color: "#e2e8f0",
                    "& .MuiOutlinedInput-notchedOutline": {
                      borderColor: alpha("#334155", 0.5),
                    },
                    "& .MuiSvgIcon-root": { color: "#64748b" },
                  }}
                >
                  {scans.map((s: any) => (
                    <MenuItem key={s.id} value={s.id}>
                      {s.website_name} - {s.security_score}/100 (
                      {new Date(s.created_at).toLocaleDateString()})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button
                variant="contained"
                onClick={() => refetch()}
                disabled={!scan1Id || !scan2Id || isFetching}
                sx={{
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  borderRadius: 1.5,
                  textTransform: "none",
                  fontWeight: 600,
                }}
              >
                {isFetching ? "Comparing..." : "Compare"}
              </Button>
            </Box>
          </Card>

          {comparison && (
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
                  p: 3,
                  textAlign: "center",
                  borderBottom: "1px solid",
                  borderColor: alpha("#334155", 0.4),
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 1,
                    mb: 1,
                  }}
                >
                  {comparison.improved ? (
                    <TrendingUp sx={{ color: "#10b981", fontSize: 36 }} />
                  ) : (
                    <TrendingDown sx={{ color: "#ef4444", fontSize: 36 }} />
                  )}
                  <Typography
                    variant="h3"
                    sx={{
                      fontWeight: 800,
                      color: comparison.improved ? "#10b981" : "#ef4444",
                    }}
                  >
                    {comparison.score_change > 0 ? "+" : ""}
                    {comparison.score_change}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ color: "#64748b" }}>
                  Score: {comparison.scan_1.score} → {comparison.scan_2.score}
                </Typography>
              </Box>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: "flex", gap: 3, mb: 3, flexWrap: "wrap" }}>
                  <Chip
                    icon={<CheckCircle />}
                    label={`${comparison.summary.fixed} Fixed`}
                    sx={{
                      bgcolor: alpha("#10b981", 0.15),
                      color: "#10b981",
                      fontWeight: 600,
                    }}
                  />
                  <Chip
                    icon={<Warning />}
                    label={`${comparison.summary.new} New`}
                    sx={{
                      bgcolor: alpha("#ef4444", 0.15),
                      color: "#ef4444",
                      fontWeight: 600,
                    }}
                  />
                </Box>

                {comparison.fixed_issues?.length > 0 && (
                  <Box sx={{ mb: 3 }}>
                    <Typography
                      sx={{ color: "#10b981", fontWeight: 600, mb: 1 }}
                    >
                      ✅ Fixed Issues ({comparison.fixed_issues.length})
                    </Typography>
                    {comparison.fixed_issues.map((issue: any, i: number) => (
                      <Box
                        key={i}
                        sx={{
                          p: 1.5,
                          mb: 0.5,
                          bgcolor: alpha("#10b981", 0.05),
                          borderRadius: 1,
                          border: "1px solid",
                          borderColor: alpha("#10b981", 0.15),
                        }}
                      >
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          <Chip
                            label={issue.severity}
                            size="small"
                            sx={{
                              bgcolor: alpha(
                                getSeverityColor(issue.severity),
                                0.15,
                              ),
                              color: getSeverityColor(issue.severity),
                              fontWeight: 600,
                              fontSize: 10,
                            }}
                          />
                          <Typography variant="body2" sx={{ color: "#e2e8f0" }}>
                            {issue.title}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}

                {comparison.new_issues?.length > 0 && (
                  <Box>
                    <Typography
                      sx={{ color: "#ef4444", fontWeight: 600, mb: 1 }}
                    >
                      ⚠️ New Issues ({comparison.new_issues.length})
                    </Typography>
                    {comparison.new_issues.map((issue: any, i: number) => (
                      <Box
                        key={i}
                        sx={{
                          p: 1.5,
                          mb: 0.5,
                          bgcolor: alpha("#ef4444", 0.05),
                          borderRadius: 1,
                          border: "1px solid",
                          borderColor: alpha("#ef4444", 0.15),
                        }}
                      >
                        <Box
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          <Chip
                            label={issue.severity}
                            size="small"
                            sx={{
                              bgcolor: alpha(
                                getSeverityColor(issue.severity),
                                0.15,
                              ),
                              color: getSeverityColor(issue.severity),
                              fontWeight: 600,
                              fontSize: 10,
                            }}
                          />
                          <Typography variant="body2" sx={{ color: "#e2e8f0" }}>
                            {issue.title}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )}

                {comparison.summary.fixed === 0 &&
                  comparison.summary.new === 0 && (
                    <Box sx={{ textAlign: "center", py: 4 }}>
                      <CheckCircle
                        sx={{ fontSize: 40, color: "#6b7280", mb: 1 }}
                      />
                      <Typography sx={{ color: "#64748b" }}>
                        No changes detected between these scans.
                      </Typography>
                    </Box>
                  )}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </Box>
  );
}
