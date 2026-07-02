import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { theme } from "@/src/theme";

type Props = {
  active?: boolean;
  bars?: number;
  color?: string;
  height?: number;
};

/**
 * Animated vertical bar waveform used for live AI call feed and voice UI.
 * Uses reanimated shared values (no per-frame setState).
 */
export default function Waveform({ active = true, bars = 28, color = theme.colors.accent, height = 48 }: Props) {
  return (
    <View style={[styles.row, { height }]}>
      {Array.from({ length: bars }).map((_, i) => (
        <Bar key={i} index={i} active={active} color={color} maxHeight={height} />
      ))}
    </View>
  );
}

function Bar({ index, active, color, maxHeight }: { index: number; active: boolean; color: string; maxHeight: number }) {
  const t = useSharedValue(0);

  useEffect(() => {
    if (active) {
      t.value = 0;
      t.value = withRepeat(
        withTiming(1, { duration: 700 + (index % 6) * 90, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      );
    } else {
      t.value = withTiming(0, { duration: 300 });
    }
  }, [active, index]);

  const style = useAnimatedStyle(() => {
    const min = maxHeight * 0.18;
    const max = maxHeight * (0.4 + ((index * 37) % 60) / 100);
    const h = interpolate(t.value, [0, 1], [min, max]);
    const opacity = interpolate(t.value, [0, 1], [0.45, 1]);
    return { height: h, opacity };
  });

  return <Animated.View style={[styles.bar, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  bar: {
    flex: 1,
    marginHorizontal: 2,
    borderRadius: 999,
    minHeight: 6,
  },
});
