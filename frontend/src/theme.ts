import { Platform } from "react-native";

export const theme = {
  colors: {
    // Deep obsidian / midnight base
    bg: "#05060B",
    bgElevated: "#0A0B14",
    surface: "#10121C",
    surfaceElevated: "#151827",
    surfaceGlass: "rgba(255, 255, 255, 0.04)",
    surfaceGlassStrong: "rgba(255, 255, 255, 0.07)",
    border: "rgba(255, 255, 255, 0.08)",
    borderStrong: "rgba(255, 255, 255, 0.14)",
    borderSubtle: "rgba(255, 255, 255, 0.05)",

    // Text
    text: "#FFFFFF",
    textDim: "#A6A9B8",
    textMuted: "#6B6E7E",
    textFaint: "#4A4D5C",

    // Accents (royal / neon)
    accent: "#6A7BFF",
    accentSoft: "rgba(106, 123, 255, 0.15)",
    accentGlow: "rgba(106, 123, 255, 0.55)",
    accentAlt: "#8B5CF6",
    cyan: "#22D3EE",
    emerald: "#34D399",
    amber: "#FBBF24",
    rose: "#F43F5E",

    // Semantic
    success: "#34D399",
    warning: "#FBBF24",
    danger: "#F43F5E",
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    pill: 999,
  },
  space: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  font: {
    heading: Platform.select({ ios: "System", android: "sans-serif", default: "System" }) as string,
    body: Platform.select({ ios: "System", android: "sans-serif", default: "System" }) as string,
    mono: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }) as string,
  },
  shadow: {
    glow: {
      shadowColor: "#6A7BFF",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.35,
      shadowRadius: 24,
      elevation: 12,
    },
    soft: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.55,
      shadowRadius: 20,
      elevation: 8,
    },
  },
};

export type Theme = typeof theme;

export const stageMeta: Record<string, { label: string; color: string; bg: string }> = {
  new: { label: "New", color: "#22D3EE", bg: "rgba(34, 211, 238, 0.14)" },
  qualified: { label: "Qualified", color: "#6A7BFF", bg: "rgba(106, 123, 255, 0.14)" },
  contacted: { label: "Contacted", color: "#FBBF24", bg: "rgba(251, 191, 36, 0.14)" },
  site_visit: { label: "Site Visit", color: "#8B5CF6", bg: "rgba(139, 92, 246, 0.16)" },
  closed: { label: "Closed", color: "#34D399", bg: "rgba(52, 211, 153, 0.16)" },
};

export const CURRENCIES = {
  USD: { code: "USD", symbol: "$", label: "US Dollar", rate: 1 },
  AED: { code: "AED", symbol: "د.إ", label: "UAE Dirham", rate: 3.67 },
  INR: { code: "INR", symbol: "₹", label: "Indian Rupee", rate: 87 },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;

/** Format an amount stored internally as USD into the given currency. */
export const money = (usd: number, currency: CurrencyCode = "USD") => {
  const c = CURRENCIES[currency] || CURRENCIES.USD;
  const v = (usd || 0) * c.rate;
  if (v >= 10_000_000) return `${c.symbol}${(v / 10_000_000).toFixed(2)}Cr`; // crore (works well for INR too)
  if (v >= 1_000_000) return `${c.symbol}${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `${c.symbol}${(v / 1_000).toFixed(1)}K`;
  return `${c.symbol}${v.toFixed(0)}`;
};
