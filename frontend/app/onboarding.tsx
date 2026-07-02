import React from "react";
import { View, StyleSheet, TouchableOpacity, Image } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";

const HERO = "https://images.unsplash.com/photo-1765046255478-55efc763637c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzR8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMHNvdW5kJTIwd2F2ZSUyMGRpZ2l0YWx8ZW58MHx8fHwxNzgxOTc3Mzg4fDA&ixlib=rb-4.1.0&q=85";

export default function Onboarding() {
  const router = useRouter();

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <Image source={{ uri: HERO }} style={styles.hero} blurRadius={4} />
      <LinearGradient
        colors={["rgba(5,6,11,0.2)", "rgba(5,6,11,0.85)", "#05060B"]}
        style={styles.heroFade}
        pointerEvents="none"
      />

      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <View style={styles.top}>
          <View style={styles.logoRow}>
            <View style={styles.logoDot} />
            <Txt variant="caption" style={{ color: theme.colors.text }}>FUTURE CARE</Txt>
          </View>
        </View>

        <View style={styles.middle}>
          <Txt variant="caption" style={styles.eyebrow}>ENTERPRISE · AI WORKFORCE</Txt>
          <Txt variant="h1" style={styles.title}>
            The AI Workforce{"\n"}for Real Estate.
          </Txt>
          <Txt variant="body" style={styles.sub}>
            Deploy an army of AI executives — trained like your best sales team. They qualify, close, book and support 24/7.
          </Txt>

          <GlassCard style={styles.waveCard}>
            <View style={styles.waveHeader}>
              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <Txt variant="caption" style={{ color: theme.colors.success }}>LIVE · AI CALL</Txt>
              </View>
              <Txt variant="caption">00:42</Txt>
            </View>
            <Waveform active bars={40} height={54} />
            <Txt variant="label" style={{ marginTop: 12, color: theme.colors.textDim }} numberOfLines={1}>
              {`"Absolutely — the Obsidian Ridge estate is available for a private viewing this Thursday…"`}
            </Txt>
          </GlassCard>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity
            testID="onboarding-signin-button"
            style={styles.primaryBtn}
            activeOpacity={0.9}
            onPress={() => router.push("/login")}
          >
            <Txt variant="bodyStrong" style={{ color: "#05060B" }}>Sign in</Txt>
            <Ionicons name="arrow-forward" size={18} color="#05060B" style={{ marginLeft: 8 }} />
          </TouchableOpacity>

          <TouchableOpacity
            testID="onboarding-create-account-button"
            style={styles.secondaryBtn}
            activeOpacity={0.9}
            onPress={() => router.push("/register")}
          >
            <Txt variant="bodyStrong" style={{ color: theme.colors.text }}>Create workspace</Txt>
          </TouchableOpacity>

          <Txt variant="caption" style={styles.footer}>SOC2 · GDPR · END-TO-END ENCRYPTED</Txt>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  hero: { position: "absolute", top: 0, left: 0, right: 0, height: 460, opacity: 0.55 },
  heroFade: { position: "absolute", top: 0, left: 0, right: 0, height: 460 },
  safe: { flex: 1, paddingHorizontal: 24 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 8 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoDot: {
    width: 12, height: 12, borderRadius: 4, backgroundColor: theme.colors.accent,
    shadowColor: theme.colors.accent, shadowOpacity: 0.9, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
  },
  middle: { flex: 1, justifyContent: "flex-end", paddingBottom: 24 },
  eyebrow: { color: theme.colors.accent, marginBottom: 14 },
  title: { fontSize: 44, lineHeight: 48, marginBottom: 16 },
  sub: { marginBottom: 24, maxWidth: 360 },
  waveCard: { marginTop: 8 },
  waveHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  livePill: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "rgba(52,211,153,0.14)", paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 999, borderWidth: 1, borderColor: "rgba(52,211,153,0.32)",
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.success },
  bottom: { paddingBottom: 8 },
  primaryBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", paddingVertical: 16, borderRadius: 14, marginBottom: 12,
  },
  secondaryBtn: {
    alignItems: "center", justifyContent: "center", paddingVertical: 15,
    borderRadius: 14, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  footer: { textAlign: "center", marginTop: 18, letterSpacing: 2 },
});
