import React from "react";
import { Text, StyleSheet, TextStyle, StyleProp } from "react-native";
import { theme } from "@/src/theme";

type Variant = "h1" | "h2" | "h3" | "body" | "bodyStrong" | "label" | "caption" | "numeric";

const map: Record<Variant, TextStyle> = {
  h1: { fontSize: 34, fontWeight: "700", letterSpacing: -1.2, color: theme.colors.text, lineHeight: 40 },
  h2: { fontSize: 24, fontWeight: "700", letterSpacing: -0.6, color: theme.colors.text, lineHeight: 30 },
  h3: { fontSize: 18, fontWeight: "600", letterSpacing: -0.3, color: theme.colors.text, lineHeight: 24 },
  body: { fontSize: 15, fontWeight: "400", color: theme.colors.textDim, lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: "600", color: theme.colors.text, lineHeight: 22 },
  label: { fontSize: 13, fontWeight: "500", color: theme.colors.textDim, lineHeight: 18 },
  caption: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textMuted,
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  numeric: {
    fontSize: 34,
    fontWeight: "700",
    color: theme.colors.text,
    letterSpacing: -1.4,
    fontVariant: ["tabular-nums"],
  },
};

export default function Txt({
  children,
  variant = "body",
  style,
  numberOfLines,
  testID,
}: {
  children: React.ReactNode;
  variant?: Variant;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  testID?: string;
}) {
  return (
    <Text testID={testID} numberOfLines={numberOfLines} style={[map[variant], style]}>
      {children}
    </Text>
  );
}

export const textStyles = StyleSheet.create(map as any);
