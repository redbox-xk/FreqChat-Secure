const NEON_BLUE = "#00AAFF";
const NEON_CYAN = "#00D4FF";
const ELECTRIC_BLUE = "#0066FF";

export const Colors = {
  background: "#EEF4FF",
  surface: "rgba(255, 255, 255, 0.82)",
  surfaceStrong: "rgba(255, 255, 255, 0.95)",
  surfaceBorder: "rgba(0, 170, 255, 0.18)",
  primary: NEON_BLUE,
  primaryGlow: "rgba(0, 170, 255, 0.35)",
  primaryDeep: ELECTRIC_BLUE,
  accent: NEON_CYAN,
  textPrimary: "#0D1526",
  textSecondary: "#4A5D80",
  textMuted: "#8BA0C0",
  white: "#FFFFFF",
  pearl: "#F8FBFF",
  silver: "#CBD8ED",
  silverLight: "#E4EDFA",
  error: "#FF3B6B",
  success: "#00E0A0",
  bubbleSent: "rgba(0, 102, 255, 0.9)",
  bubbleReceived: "rgba(255, 255, 255, 0.90)",
  locked: "rgba(0, 170, 255, 0.08)",
  glassCard: "rgba(255, 255, 255, 0.75)",
  neonGlow: "rgba(0, 212, 255, 0.5)",
  gradientStart: "#E8F1FF",
  gradientEnd: "#F8FBFF",
};

export default {
  light: {
    text: Colors.textPrimary,
    background: Colors.background,
    tint: Colors.primary,
    tabIconDefault: Colors.textMuted,
    tabIconSelected: Colors.primary,
  },
};
