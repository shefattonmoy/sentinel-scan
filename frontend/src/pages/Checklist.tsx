import React from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  LinearProgress,
  alpha,
  Chip,
  IconButton,
  Menu,
  MenuItem,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowBack,
  CheckCircle,
  MoreVert,
  Timeline,
} from "@mui/icons-material";
import api from "../services/api";
import toast from "react-hot-toast";

export default function Checklist() {
  const { scanId } = useParams<{ scanId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [anchorEl, setAnchorEl] = React.useState<null | {
    el: HTMLElement;
    id: string;
  }>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["checklist", scanId],
    queryFn: () =>
      api
        .get(`/vulnerabilities/checklist/?scan_id=${scanId}`)
        .then((r) => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.post(`/vulnerabilities/${id}/update_status/`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["checklist", scanId] });
      toast.success("Status updated!");
    },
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

  const getStatusColor = (s: string) => {
    const c: Record<string, string> = {
      fixed: "#10b981",
      in_progress: "#3b82f6",
      accepted_risk: "#f59e0b",
      open: "#ef4444",
    };
    return c[s] || "#6b7280";
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 4 }}>
        <IconButton
          onClick={() => navigate(`/scans/${scanId}`)}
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
            Remediation Checklist
          </Typography>
        </Box>
      </Box>

      {data && (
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
              sx={{ display: "flex", justifyContent: "space-between", mb: 2 }}
            >
              <Typography variant="h6" sx={{ color: "#e2e8f0" }}>
                Progress
              </Typography>
              <Typography variant="h6" sx={{ color: "#10b981" }}>
                {data.progress}%
              </Typography>
            </Box>
            <LinearProgress
              variant="determinate"
              value={data.progress}
              sx={{
                height: 10,
                borderRadius: 5,
                bgcolor: alpha("#334155", 0.5),
                "& .MuiLinearProgress-bar": {
                  bgcolor: "#10b981",
                  borderRadius: 5,
                },
              }}
            />
            <Box sx={{ display: "flex", gap: 2, mt: 2 }}>
              <Chip
                label={`✅ ${data.fixed} Fixed`}
                size="small"
                sx={{ color: "#10b981" }}
              />
              <Chip
                label={`🔄 ${data.in_progress} In Progress`}
                size="small"
                sx={{ color: "#3b82f6" }}
              />
              <Chip
                label={`⚠️ ${data.accepted_risk} Accepted`}
                size="small"
                sx={{ color: "#f59e0b" }}
              />
              <Chip
                label={`❌ ${data.open} Open`}
                size="small"
                sx={{ color: "#ef4444" }}
              />
            </Box>
          </CardContent>
        </Card>
      )}

      {data?.items?.map((item: any) => (
        <Card
          key={item.id}
          sx={{
            bgcolor: "#1a2332",
            border: "1px solid",
            borderLeft: "4px solid",
            borderLeftColor: getSeverityColor(item.severity),
            borderRadius: 2,
            mb: 1.5,
          }}
        >
          <CardContent
            sx={{
              p: 2,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Box>
              <Box
                sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}
              >
                <Typography variant="subtitle2" sx={{ color: "#e2e8f0" }}>
                  {item.title}
                </Typography>
                <Chip
                  label={item.severity}
                  size="small"
                  sx={{
                    bgcolor: alpha(getSeverityColor(item.severity), 0.15),
                    color: getSeverityColor(item.severity),
                    fontWeight: 600,
                    fontSize: 10,
                  }}
                />
                <Chip
                  label={item.status.replace("_", " ")}
                  size="small"
                  sx={{
                    bgcolor: alpha(getStatusColor(item.status), 0.15),
                    color: getStatusColor(item.status),
                    fontWeight: 500,
                    fontSize: 10,
                    textTransform: "capitalize",
                  }}
                />
              </Box>
              <Typography variant="caption" sx={{ color: "#10b981" }}>
                💡 {item.recommendation}
              </Typography>
            </Box>
            <IconButton
              onClick={(e) => setAnchorEl({ el: e.currentTarget, id: item.id })}
              size="small"
              sx={{ color: "#64748b" }}
            >
              <MoreVert />
            </IconButton>
          </CardContent>
        </Card>
      ))}

      <Menu
        anchorEl={anchorEl?.el}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        {["fixed", "in_progress", "accepted_risk", "open"].map((status) => (
          <MenuItem
            key={status}
            onClick={() => {
              updateMutation.mutate({ id: anchorEl!.id, status });
              setAnchorEl(null);
            }}
            sx={{ color: "#e2e8f0", textTransform: "capitalize" }}
          >
            {status.replace("_", " ")}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
