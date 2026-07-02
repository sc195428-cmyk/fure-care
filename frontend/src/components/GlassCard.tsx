import React from "react";
import { View, StyleSheet, ViewStyle, StyleProp, Platform } from "react-native";
import { BlurView } from "expo-blur";
import { theme } from "@/src/theme";

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  padded?: boolean;
  glow?: boolean;
  testID?: string;
};

export default function GlassCard({ children, style, intensity = 40, padded = true, glow, testID }: Props) {
  const inner = (
    <View style={[styles.inner, padded && styles.pad, glow && styles.glow]}>{children}</View>
  );

  // BlurView works well on iOS; on Android BlurView is heavier — still supported in expo-blur v15.
  if (Platform.OS === "web") {
    return (
      <View testID={testID} style={[styles.container, styles.webFallback, style]}>
        {inner}
      </View>
    );
  }

  return (
    <View testID={testID} style={[styles.container, style]}>
      <BlurView intensity={intensity} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, styles.tint]} />
      {inner}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: theme.radius.xxl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  webFallback: {
    backgroundColor: theme.colors.surface,
  },
  tint: {
    backgroundColor: "rgba(10, 12, 22, 0.55)",
  },
  inner: {
    position: "relative",
  },
  pad: {
    padding: theme.space.xl,
  },
  glow: {
    borderColor: "rgba(106, 123, 255, 0.35)",
  },
});
