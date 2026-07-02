import React from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

/** Full-screen dark gradient background: obsidian → navy → violet halo. */
export default function BackgroundGradient() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={["#05060B", "#080A18", "#0A0C1E"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />
      {/* Soft accent halo top-right */}
      <LinearGradient
        colors={["rgba(106,123,255,0.18)", "rgba(139,92,246,0.05)", "transparent"]}
        style={[StyleSheet.absoluteFill, styles.halo]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.2, y: 0.8 }}
      />
      {/* Bottom cyan glow */}
      <LinearGradient
        colors={["transparent", "rgba(34,211,238,0.06)"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.2, y: 0.4 }}
        end={{ x: 0.8, y: 1 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  halo: {},
});
