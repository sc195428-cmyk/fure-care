import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

export default function CallFlow() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [steps, setSteps] = useState<any[]>([]);

  useEffect(() => {
    api.callFlow().then((r: any) => setSteps(r.steps || [])).catch(() => {});
  }, []);

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="callflow-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CALL FLOW</Txt>
          <View style={styles.iconBtn}><Ionicons name="play-outline" size={18} color={theme.colors.text} /></View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <Txt variant="caption" style={{ color: theme.colors.accent }}>MAYA · 11-STEP BLUEPRINT</Txt>
          <Txt variant="h1" style={{ marginTop: 8, marginBottom: 10 }}>AI Call Flow</Txt>
          <Txt variant="body" style={{ marginBottom: 24 }}>
            Every conversation follows this luxury-grade choreography. Maya never rushes, never pressures — she guides.
          </Txt>

          {steps.map((s, i) => (
            <View key={s.step} style={styles.stepRow}>
              <View style={styles.stepLeft}>
                <View style={styles.stepNumberWrap}>
                  <Txt variant="bodyStrong" style={{ color: theme.colors.accent }}>{s.step.toString().padStart(2, "0")}</Txt>
                </View>
                {i < steps.length - 1 && <View style={styles.stepLine} />}
              </View>
              <GlassCard style={styles.stepCard}>
                <View style={styles.stepHead}>
                  <Txt variant="h3">{s.name}</Txt>
                  <Ionicons name={iconFor(i)} size={16} color={theme.colors.accent} />
                </View>
                <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 6 }}>{s.goal}</Txt>
                <View style={styles.exampleBox}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 6 }}>EXAMPLE</Txt>
                  <Txt variant="body" style={{ color: theme.colors.text, fontStyle: "italic" }}>&ldquo;{s.example}&rdquo;</Txt>
                </View>
              </GlassCard>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const ICONS = [
  "hand-left-outline", "person-outline", "time-outline",
  "clipboard-outline", "star-outline", "shield-checkmark-outline",
  "checkmark-done-outline", "calendar-outline", "swap-horizontal-outline",
  "save-outline", "notifications-outline",
];
function iconFor(i: number): any {
  return ICONS[i] || "checkmark-outline";
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  stepRow: { flexDirection: "row", marginBottom: 12 },
  stepLeft: { alignItems: "center", width: 42, marginRight: 12 },
  stepNumberWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: "rgba(106,123,255,0.10)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  stepLine: { width: 1, flex: 1, backgroundColor: theme.colors.border, marginTop: 8, minHeight: 24 },
  stepCard: { flex: 1 },
  stepHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  exampleBox: {
    marginTop: 12, padding: 12, borderRadius: 12,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
});
