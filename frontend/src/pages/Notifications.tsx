// frontend/src/pages/Notifications.tsx (NEW FILE)
import React from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  alpha,
  Chip,
  IconButton,
  Button,
} from "@mui/material";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Notifications as NotifIcon,
  CheckCircle,
  Campaign,
  BugReport,
  Assessment,
  Info,
  Delete,
} from "@mui/icons-material";
import api from "../services/api";
import toast from "react-hot-toast";

export default function Notifications() {
  const queryClient = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.get("/notifications/").then((r) => r.data),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.post(`/notifications/${id}/mark_read/`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => api.post("/notifications/mark_all_read/"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("All marked as read!");
    },
  });

  const getIcon = (type: string) => {
    switch (type) {
      case "scan_complete":
        return <CheckCircle sx={{ color: "#10b981", fontSize: 20 }} />;
      case "vulnerability_found":
        return <BugReport sx={{ color: "#ef4444", fontSize: 20 }} />;
      case "report_ready":
        return <Assessment sx={{ color: "#3b82f6", fontSize: 20 }} />;
      case "system":
        return <Campaign sx={{ color: "#818cf8", fontSize: 20 }} />;
      default:
        return <Info sx={{ color: "#6b7280", fontSize: 20 }} />;
    }
  };

  const items = Array.isArray(notifications)
    ? notifications
    : notifications?.results || [];

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 4,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <NotifIcon sx={{ color: "#818cf8", fontSize: 28 }} />
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              background: "linear-gradient(135deg, #e2e8f0, #818cf8)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            Notifications
          </Typography>
        </Box>
        {items.length > 0 && (
          <Button
            variant="outlined"
            size="small"
            onClick={() => markAllReadMutation.mutate()}
            sx={{
              borderColor: alpha("#818cf8", 0.5),
              color: "#818cf8",
              borderRadius: 1.5,
              textTransform: "none",
            }}
          >
            Mark All Read
          </Button>
        )}
      </Box>

      {items.length > 0 ? (
        items.map((notif: any) => (
          <Card
            key={notif.id}
            sx={{
              bgcolor: "#1a2332",
              border: "1px solid",
              borderColor: alpha("#334155", 0.5),
              borderRadius: 2,
              mb: 1.5,
              opacity: notif.is_read ? 0.6 : 1,
              transition: "all 0.3s ease",
              "&:hover": { borderColor: alpha("#6366f1", 0.4) },
            }}
          >
            <CardContent
              sx={{ p: 2, display: "flex", alignItems: "flex-start", gap: 2 }}
            >
              <Box sx={{ mt: 0.3 }}>{getIcon(notif.notification_type)}</Box>
              <Box sx={{ flex: 1 }}>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 0.5,
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    sx={{ color: "#e2e8f0", fontWeight: 600 }}
                  >
                    {notif.title}
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    {!notif.is_read && (
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          bgcolor: "#3b82f6",
                        }}
                      />
                    )}
                    <Typography variant="caption" sx={{ color: "#475569" }}>
                      {new Date(notif.created_at).toLocaleDateString()}
                    </Typography>
                  </Box>
                </Box>
                <Typography
                  variant="body2"
                  sx={{ color: "#94a3b8", fontSize: 13 }}
                >
                  {notif.message}
                </Typography>
              </Box>
              {!notif.is_read && (
                <IconButton
                  size="small"
                  onClick={() => markReadMutation.mutate(notif.id)}
                  sx={{ color: "#64748b", "&:hover": { color: "#10b981" } }}
                >
                  <CheckCircle sx={{ fontSize: 18 }} />
                </IconButton>
              )}
            </CardContent>
          </Card>
        ))
      ) : (
        <Box sx={{ textAlign: "center", py: 10 }}>
          <NotifIcon sx={{ fontSize: 56, color: "#334155", mb: 2 }} />
          <Typography
            variant="h6"
            sx={{ color: "#e2e8f0", fontWeight: 600, mb: 1 }}
          >
            No Notifications
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b" }}>
            You're all caught up!
          </Typography>
        </Box>
      )}
    </Box>
  );
}
