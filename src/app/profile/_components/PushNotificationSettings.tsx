"use client"

import { useEffect, useState } from "react"
import { Box, Button, CircularProgress, Paper, Stack, Switch, Typography } from "@mui/material"
import { NotificationsActive } from "@mui/icons-material"
import toast from "react-hot-toast"
import {
  fetchNotificationPreferences,
  getPushPermissionState,
  isPushConfigured,
  requestPushPermissionAndRegister,
  updateNotificationPreferences,
  type NotificationPreferences,
  type PushPermissionState,
} from "@/lib/firebaseMessaging"

// Matches the profile page palette (themeColors in ./index.tsx).
const colors = {
  primary: "#00a77f",
  primaryGradient: "linear-gradient(135deg,#00a77f 0%,#00a77f 100%)",
  surface: "#1f1f1f",
  border: "rgba(255,255,255,0.12)",
  text: "#ffffff",
  textDim: "rgba(255,255,255,0.72)",
}

const CATEGORIES: Array<{
  key: keyof NotificationPreferences
  label: string
  description: string
}> = [
  {
    key: "matchReminders",
    label: "Match reminders",
    description: "24 hours and 1 hour before kick-off",
  },
  {
    key: "statsReminders",
    label: "Match statistics & voting reminders",
    description: "When the final score is added and 24 hours after the match",
  },
  {
    key: "achievements",
    label: "Achievements & ranking updates",
    description: "When you unlock achievements or reach a new level",
  },
]

export default function PushNotificationSettings({ token }: { token: string | null }) {
  const [permission, setPermission] = useState<PushPermissionState | "unknown">("unknown")
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null)
  const [loadingPreferences, setLoadingPreferences] = useState(true)
  const [savingKey, setSavingKey] = useState<keyof NotificationPreferences | null>(null)
  const [enabling, setEnabling] = useState(false)

  useEffect(() => {
    setPermission(getPushPermissionState())
  }, [])

  useEffect(() => {
    if (!token) {
      setLoadingPreferences(false)
      return
    }
    let cancelled = false
    setLoadingPreferences(true)
    fetchNotificationPreferences(token)
      .then((prefs) => {
        if (!cancelled) setPreferences(prefs)
      })
      .catch(() => {
        // Keep defaults shown; switches stay usable and will retry on change.
        if (!cancelled) {
          setPreferences({ matchReminders: true, statsReminders: true, achievements: true })
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPreferences(false)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const handleEnable = async () => {
    if (!isPushConfigured()) {
      toast("Push notifications are not set up yet.")
      return
    }
    if (!token) {
      toast.error("Please log in again to enable push notifications.")
      return
    }
    setEnabling(true)
    try {
      const result = await requestPushPermissionAndRegister(token)
      setPermission(result)
      if (result === "granted") {
        toast.success("Push notifications enabled!")
      } else if (result === "denied") {
        toast.error("Notifications are blocked in your browser settings.")
      }
    } finally {
      setEnabling(false)
    }
  }

  const handleToggle = async (key: keyof NotificationPreferences, value: boolean) => {
    if (!token || !preferences) return
    const previous = preferences
    setPreferences({ ...preferences, [key]: value })
    setSavingKey(key)
    try {
      const saved = await updateNotificationPreferences(token, { [key]: value })
      setPreferences(saved)
    } catch {
      setPreferences(previous)
      toast.error("Could not save notification settings. Please try again.")
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <Paper
      sx={{
        p: { xs: 2, sm: 3 },
        mt: 2,
        borderRadius: { xs: 0, sm: 5 },
        width: "100%",
        maxWidth: { xs: "100%", sm: 650 },
        mx: { xs: 0, sm: "auto" },
        background: colors.surface,
        border: `1px solid ${colors.border}`,
        color: colors.text,
      }}
    >
      <Typography
        variant="h6"
        fontWeight={800}
        sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}
      >
        <NotificationsActive sx={{ color: colors.primary }} />
        Push Notifications
      </Typography>

      {permission === "granted" && (
        <Typography sx={{ fontSize: 13, color: colors.textDim, mb: 1 }}>
          Push notifications are enabled on this device.
        </Typography>
      )}

      {permission === "denied" && (
        <Typography sx={{ fontSize: 13, color: colors.textDim, mb: 1 }}>
          Notifications are blocked for this site in your browser settings. Allow
          notifications for Champion Footballer in your browser to receive match
          reminders and updates.
        </Typography>
      )}

      {permission === "unsupported" && (
        <Typography sx={{ fontSize: 13, color: colors.textDim, mb: 1 }}>
          Push notifications are not supported in this browser.
        </Typography>
      )}

      {(permission === "default" || permission === "unknown") && (
        <Button
          variant="contained"
          onClick={handleEnable}
          disabled={enabling}
          sx={{
            background: colors.primaryGradient,
            fontWeight: 700,
            height: 44,
            px: 3,
            borderRadius: 1,
            mb: 1,
            boxShadow: "0 6px 16px -4px rgba(0,0,0,0.6)",
            "&:hover": { opacity: 0.9 },
          }}
        >
          {enabling ? (
            <CircularProgress size={20} sx={{ color: "#fff" }} />
          ) : (
            "Enable push notifications"
          )}
        </Button>
      )}

      <Stack spacing={0.5} sx={{ mt: 1 }}>
        {CATEGORIES.map(({ key, label, description }) => (
          <Box
            key={key}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
              py: 1,
              borderTop: `1px solid ${colors.border}`,
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 15, fontWeight: 600, color: colors.text }}>
                {label}
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: colors.textDim }}>
                {description}
              </Typography>
            </Box>
            <Switch
              checked={preferences ? preferences[key] : true}
              disabled={loadingPreferences || savingKey === key || !token}
              onChange={(event) => handleToggle(key, event.target.checked)}
              inputProps={{ "aria-label": label }}
              sx={{
                "& .MuiSwitch-switchBase.Mui-checked": { color: colors.primary },
                "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                  backgroundColor: colors.primary,
                },
              }}
            />
          </Box>
        ))}
      </Stack>
    </Paper>
  )
}
