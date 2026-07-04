import React from "react";
import { Box, Typography, Card, CardContent, alpha } from "@mui/material";
import { Assessment } from "@mui/icons-material";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function Reports() {
  const navigate = useNavigate();
  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => api.get("/scans/dashboard_stats/").then((res) => res.data),
  });

  return (
    <Box>
      <Typography
        variant="h4"
        sx={{
          fontWeight: 800,
          background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          mb: 4,
        }}
      >
        Reports
      </Typography>
      <Card
        sx={{
          bgcolor: "#1a2332",
          border: "1px solid",
          borderColor: alpha("#334155", 0.6),
          borderRadius: 2.5,
        }}
      >
        <CardContent>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
            <Assessment sx={{ color: "#818cf8" }} />
            <Typography variant="h6" sx={{ fontWeight: 600, color: "#e2e8f0" }}>
              Scan History
            </Typography>
          </Box>
          {stats?.recent_scans?.length > 0 ? (
            stats.recent_scans.map((scan: any) => (
              <Box
                key={scan.id}
                onClick={() => navigate(`/scans/${scan.id}`)}
                sx={{
                  p: 2,
                  mb: 1.5,
                  cursor: "pointer",
                  borderRadius: 1.5,
                  bgcolor: alpha("#6366f1", 0.03),
                  border: "1px solid",
                  borderColor: alpha("#334155", 0.3),
                  "&:hover": { bgcolor: alpha("#6366f1", 0.06) },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 2,
                  }}
                >
                  <Box>
                    <Typography variant="subtitle2" sx={{ color: "#e2e8f0" }}>
                      {scan.website_name}
                    </Typography>
                    <Typography variant="caption" sx={{ color: "#64748b" }}>
                      {scan.website_url}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 3 }}>
                    {scan.security_score && (
                      <Typography
                        sx={{
                          fontWeight: 700,
                          color:
                            scan.security_score >= 80 ? "#10b981" : "#f59e0b",
                        }}
                      >
                        {scan.security_score}/100
                      </Typography>
                    )}
                    <Typography variant="caption" sx={{ color: "#64748b" }}>
                      {new Date(scan.created_at).toLocaleDateString()}
                    </Typography>
                  </Box>
                </Box>
              </Box>
            ))
          ) : (
            <Typography sx={{ color: "#64748b", textAlign: "center", py: 4 }}>
              No reports yet.
            </Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
