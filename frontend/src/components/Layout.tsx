import React, { useState, useEffect } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  AppBar,
  Box,
  CssBaseline,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  alpha,
  Tooltip,
  Badge,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Dashboard,
  Language,
  Assessment,
  Person,
  Logout,
  Security,
  Notifications,
  History,
  BarChart
} from "@mui/icons-material";
import { useAuth } from "../contexts/AuthContext";
import api from "../services/api";

const drawerWidth = 260;

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Check if user is superuser (admin)
  const isAdmin = (user as any)?.is_superuser || (user as any)?.is_staff;

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const res = await api.get("/notifications/unread_count/");
      setUnreadCount(res.data.count || 0);
    } catch {}
  };

  const menuItems = [
    { text: "Dashboard", icon: <Dashboard />, path: "/dashboard" },
    { text: "Websites", icon: <Language />, path: "/websites" },
    { text: "Reports", icon: <Assessment />, path: "/reports" },
    { text: "Monitoring", icon: <BarChart />, path: "/monitoring" },
    { text: "Profile", icon: <Person />, path: "/profile" },
    // Only show Audit Log for admin users
    ...(isAdmin
      ? [{ text: "Audit Log", icon: <History />, path: "/audit" }]
      : []),
  ];

  const isActive = (path: string) => location.pathname === path;

  const drawer = (
    <Box sx={{ height: "100%", bgcolor: "#0f172a" }}>
      <Toolbar sx={{ px: 2.5 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 1.5,
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 12px rgba(99, 102, 241, 0.4)",
            }}
          >
            <Security sx={{ color: "white", fontSize: 20 }} />
          </Box>
          <Typography sx={{ fontWeight: 800, fontSize: 18, color: "#e2e8f0" }}>
            Sentinel
            <Box component="span" sx={{ color: "#818cf8" }}>
              Scan
            </Box>
          </Typography>
        </Box>
      </Toolbar>
      <Divider sx={{ borderColor: alpha("#334155", 0.5), mx: 2 }} />
      <List sx={{ px: 1.5, pt: 2 }}>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              onClick={() => {
                navigate(item.path);
                setMobileOpen(false);
              }}
              sx={{
                borderRadius: 1.5,
                mb: 0.5,
                py: 1.2,
                px: 1.5,
                color: isActive(item.path) ? "white" : "#94a3b8",
                bgcolor: isActive(item.path)
                  ? alpha("#6366f1", 0.2)
                  : "transparent",
                "&:hover": { bgcolor: alpha("#6366f1", 0.1), color: "#e2e8f0" },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 40,
                  color: isActive(item.path) ? "#818cf8" : "#64748b",
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.text}
                slotProps={{
                  primary: {
                    sx: {
                      fontSize: 14,
                      fontWeight: isActive(item.path) ? 600 : 500,
                    },
                  },
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", bgcolor: "#0f172a", minHeight: "100vh" }}>
      <CssBaseline />
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          bgcolor: alpha("#1a2332", 0.8),
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid",
          borderColor: alpha("#334155", 0.5),
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={() => setMobileOpen(!mobileOpen)}
            sx={{ mr: 2, display: { sm: "none" }, color: "#94a3b8" }}
          >
            <MenuIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Tooltip title="Notifications">
              <IconButton
                sx={{ color: "#64748b" }}
                onClick={() => navigate("/notifications")}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <Notifications sx={{ fontSize: 20 }} />
                </Badge>
              </IconButton>
            </Tooltip>
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)}>
              <Avatar
                sx={{
                  width: 34,
                  height: 34,
                  background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                {user?.username?.[0]?.toUpperCase() || "U"}
              </Avatar>
            </IconButton>
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={() => setAnchorEl(null)}
              slotProps={{
                paper: {
                  sx: {
                    mt: 1.5,
                    bgcolor: "#1e293b",
                    border: "1px solid",
                    borderColor: alpha("#334155", 0.6),
                    borderRadius: 2,
                    minWidth: 200,
                  },
                },
              }}
            >
              <MenuItem
                onClick={() => {
                  setAnchorEl(null);
                  navigate("/profile");
                }}
              >
                <Person sx={{ mr: 1.5, fontSize: 18, color: "#64748b" }} />{" "}
                Profile
              </MenuItem>
              {isAdmin && (
                <MenuItem
                  onClick={() => {
                    setAnchorEl(null);
                    navigate("/audit");
                  }}
                >
                  <History sx={{ mr: 1.5, fontSize: 18, color: "#64748b" }} />{" "}
                  Audit Log
                </MenuItem>
              )}
              <Divider sx={{ borderColor: alpha("#334155", 0.5) }} />
              <MenuItem
                onClick={() => {
                  setAnchorEl(null);
                  logout();
                  navigate("/login");
                }}
                sx={{ color: "#ef4444" }}
              >
                <Logout sx={{ mr: 1.5, fontSize: 18, color: "#ef4444" }} /> Sign
                Out
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: "block", sm: "none" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
              bgcolor: "#0f172a",
              borderColor: alpha("#334155", 0.5),
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: "none", sm: "block" },
            "& .MuiDrawer-paper": {
              boxSizing: "border-box",
              width: drawerWidth,
              bgcolor: "#0f172a",
              borderColor: alpha("#334155", 0.5),
            },
          }}
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
          bgcolor: "#0f172a",
          minHeight: "100vh",
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
