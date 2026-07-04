// frontend/src/pages/AuditLog.tsx (NEW FILE)
import React from "react";
import { Box, Typography, Card, CardContent, alpha, Chip } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import {
  History,
  Login,
  Logout,
  Add,
  Edit,
  Delete,
  Security,
  Assessment,
  BugReport,
} from "@mui/icons-material";
import api from "../services/api";

export default function AuditLog() {
  const { data: logs } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: () => api.get("/audit/").then((r) => r.data),
  });

  const getIcon = (action: string) => {
    if (action.includes("login"))
      return <Login sx={{ fontSize: 18, color: "#10b981" }} />;
    if (action.includes("logout"))
      return <Logout sx={{ fontSize: 18, color: "#64748b" }} />;
    if (action.includes("added") || action.includes("registered"))
      return <Add sx={{ fontSize: 18, color: "#3b82f6" }} />;
    if (action.includes("updated") || action.includes("changed"))
      return <Edit sx={{ fontSize: 18, color: "#f59e0b" }} />;
    if (action.includes("deleted"))
      return <Delete sx={{ fontSize: 18, color: "#ef4444" }} />;
    if (action.includes("scan"))
      return <Assessment sx={{ fontSize: 18, color: "#818cf8" }} />;
    if (action.includes("2fa"))
      return <Security sx={{ fontSize: 18, color: "#a78bfa" }} />;
    return <History sx={{ fontSize: 18, color: "#6b7280" }} />;
  };

  const getActionColor = (action: string) => {
    if (
      action.includes("login") ||
      action.includes("registered") ||
      action.includes("added")
    )
      return "#10b981";
    if (action.includes("logout")) return "#64748b";
    if (action.includes("updated") || action.includes("changed"))
      return "#f59e0b";
    if (action.includes("deleted") || action.includes("failed"))
      return "#ef4444";
    return "#818cf8";
  };

  const items = Array.isArray(logs) ? logs : logs?.results || [];

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 4 }}>
        <History sx={{ color: "#818cf8", fontSize: 28 }} />
        <Typography
          variant="h4"
          sx={{
            fontWeight: 800,
            background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Audit Log
        </Typography>
      </Box>

      {items.length > 0 ? (
        items.map((log: any) => (
          <Card
            key={log.id}
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.5),
              borderRadius: 2,
              mb: 1,
            }}
          >
            <CardContent
              sx={{ p: 2, display: "flex", alignItems: "center", gap: 2 }}
            >
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: 1.5,
                  bgcolor: alpha(getActionColor(log.action), 0.1),
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {getIcon(log.action)}
              </Box>
              <Box sx={{ flex: 1 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ color: "#e2e8f0", fontWeight: 500 }}
                  >
                    {log.description}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#475569" }}>
                    {new Date(log.created_at).toLocaleString()}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                    mt: 0.3,
                  }}
                >
                  <Chip
                    label={log.action.replace(/_/g, " ")}
                    size="small"
                    sx={{
                      bgcolor: alpha(getActionColor(log.action), 0.15),
                      color: getActionColor(log.action),
                      fontWeight: 500,
                      fontSize: 10,
                      height: 20,
                      textTransform: "capitalize",
                    }}
                  />
                  {log.ip_address && (
                    <Typography variant="caption" sx={{ color: "#475569" }}>
                      IP: {log.ip_address}
                    </Typography>
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>
        ))
      ) : (
        <Box sx={{ textAlign: "center", py: 10 }}>
          <History sx={{ fontSize: 56, color: "#334155", mb: 2 }} />
          <Typography variant="h6" sx={{ color: "#e2e8f0", fontWeight: 600 }}>
            No Activity Yet
          </Typography>
        </Box>
      )}
    </Box>
  );
}
