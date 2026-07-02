import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

export default function CallDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [call, setCall] = useState<any | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    (async () => {
      const [c, e] = await Promise.all([api.calls().then((all) => all.find((x: any) => x.id === id)), api.employees()]);
      setCall(c);
      setEmployees(e);
    })();
  }, [id]);

  const emp = call ? employees.find((e) => e.id === call.ai_employee_id) : null;

  if (!call) {
    return (
      <View style={styles.wrap}>
        <BackgroundGradient />
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={theme.colors.accent} />
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="call-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CALL · {call.id.slice(0, 6).toUpperCase()}</Txt>
          <View style={styles.iconBtn}>
            <Ionicons name="share-outline" size={18} color={theme.colors.text} />
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <GlassCard style={styles.hero} glow>
            {emp && (
              <View style={styles.empRow}>
                <Image source={{ uri: emp.avatar }} style={styles.empImg} />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted }}>AI EXECUTIVE</Txt>
                  <Txt variant="h3" style={{ marginTop: 2 }}>{emp.name}</Txt>
                  <Txt variant="label" style={{ color: theme.colors.textDim }}>{emp.role}</Txt>
                </View>
                <View style={styles.sentiment}>
                  <Txt variant="caption" style={{ color: theme.colors.success }}>{String(call.sentiment).replace("_", " ").toUpperCase()}</Txt>
                </View>
              </View>
            )}

            <View style={styles.waveWrap}>
              <Waveform active={playing} bars={44} height={72} />
            </View>

            <View style={styles.playRow}>
              <Txt variant="label" style={{ color: theme.colors.textMuted }}>{formatDur(0)}</Txt>
              <TouchableOpacity
                testID="call-play-button"
                onPress={() => setPlaying((p) => !p)}
                style={styles.playBtn}
                activeOpacity={0.85}
              >
                <Ionicons name={playing ? "pause" : "play"} size={20} color="#05060B" />
              </TouchableOpacity>
              <Txt variant="label" style={{ color: theme.colors.textMuted }}>{formatDur(call.duration_sec)}</Txt>
            </View>
            <Txt variant="caption" style={{ textAlign: "center", marginTop: 12, color: theme.colors.textFaint }}>
              VOICE PLAYBACK · MOCKED (BRING ELEVENLABS KEY)
            </Txt>
          </GlassCard>

          <Txt variant="caption" style={styles.sectionLbl}>LIVE TRANSCRIPT</Txt>

          {call.transcript.map((line: any, i: number) => (
            <View key={i} style={[styles.msgRow, line.speaker === "ai" ? styles.msgAi : styles.msgLead]}>
              <Txt variant="caption" style={{ color: line.speaker === "ai" ? theme.colors.accent : theme.colors.cyan, marginBottom: 4 }}>
                {line.speaker === "ai" ? (emp?.name || "AI").toUpperCase() : call.lead_name.toUpperCase()}
              </Txt>
              <Txt variant="body" style={{ color: theme.colors.text }}>{line.text}</Txt>
            </View>
          ))}

          <GlassCard style={{ marginTop: 20 }}>
            <View style={styles.summaryRow}>
              <Ionicons name="sparkles" size={16} color={theme.colors.accent} />
              <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 8 }}>AI SUMMARY</Txt>
            </View>
            <Txt variant="body" style={{ marginTop: 10, color: theme.colors.text, lineHeight: 22 }}>
              Prospect is highly engaged. Budget aligns. Next best action: dispatch closer within the hour with comparative brief. Sentiment reads {String(call.sentiment).replace("_", " ")}.
            </Txt>
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function formatDur(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  hero: { paddingVertical: 22 },
  empRow: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  empImg: { width: 52, height: 52, borderRadius: 16 },
  sentiment: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(52,211,153,0.35)", backgroundColor: "rgba(52,211,153,0.14)",
  },
  waveWrap: { paddingVertical: 6 },
  playRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  playBtn: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: "#FFFFFF",
    alignItems: "center", justifyContent: "center",
  },
  sectionLbl: { marginTop: 24, marginBottom: 12, color: theme.colors.textMuted },
  msgRow: {
    padding: 16, borderRadius: 18, borderWidth: 1, borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceGlass, marginBottom: 10,
  },
  msgAi: { borderColor: "rgba(106,123,255,0.28)", backgroundColor: "rgba(106,123,255,0.08)" },
  msgLead: {},
  summaryRow: { flexDirection: "row", alignItems: "center" },
});
