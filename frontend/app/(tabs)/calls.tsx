import React, { useCallback, useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

const STATUS_META: Record<string, { label: string; color: string; icon: any }> = {
  queued: { label: "QUEUED", color: theme.colors.textMuted, icon: "hourglass-outline" },
  dialing: { label: "DIALING", color: theme.colors.amber, icon: "call-outline" },
  ringing: { label: "RINGING", color: theme.colors.cyan, icon: "notifications-outline" },
  connected: { label: "CONNECTED", color: theme.colors.success, icon: "radio" },
  busy: { label: "BUSY · RETRY", color: theme.colors.warning, icon: "reload-outline" },
  wrong_number: { label: "WRONG NUMBER", color: theme.colors.danger, icon: "close-circle-outline" },
};

const SAMPLE_SUGGESTIONS = [
  { icon: "bulb-outline", text: "Client hesitated on price — offer flexible payment plan." },
  { icon: "sparkles-outline", text: "Highlight the private helipad amenity — matches profile." },
  { icon: "swap-horizontal-outline", text: "Ready to transfer to Julian (Closer). Confidence: 92%." },
];

const SAMPLE_TRANSCRIPT = [
  { speaker: "ai", text: "Good afternoon — this is Maya from Future Care. May I have a moment of your time?", emotion: "warm" },
  { speaker: "lead", text: "Yes, go ahead.", emotion: "neutral" },
  { speaker: "ai", text: "Wonderful. I saw you inquired about Obsidian Ridge Estate. Is this primarily for personal residence?", emotion: "warm" },
  { speaker: "lead", text: "Yes, but also potentially an investment.", emotion: "engaged" },
  { speaker: "ai", text: "Perfect. May I ask what timeline you're working within?", emotion: "curious" },
];

const EMOTIONS = [
  { label: "Warm", value: 82, color: theme.colors.emerald },
  { label: "Interested", value: 74, color: theme.colors.accent },
  { label: "Cautious", value: 32, color: theme.colors.amber },
  { label: "Objection", value: 12, color: theme.colors.danger },
];

export default function CallingCenter() {
  const insets = useSafeAreaInsets();
  const [queue, setQueue] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [recording, setRecording] = useState(true);

  const load = useCallback(async () => {
    try { setQueue(await api.callQueue()); } catch (e) { console.log(e); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, [load]);

  const activeCall = queue.find((q) => q.status === "connected") || queue[0];

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={theme.colors.accent} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CONTROL CENTER</Txt>
              <Txt variant="h2" style={{ marginTop: 4 }}>Calling Center</Txt>
            </View>
            <View style={styles.iconBtn}><Ionicons name="options-outline" size={18} color={theme.colors.text} /></View>
          </View>

          {/* Mode switch */}
          <View style={styles.modeRow}>
            {(["auto", "manual"] as const).map((m) => (
              <TouchableOpacity
                key={m}
                testID={`mode-${m}`}
                onPress={() => setMode(m)}
                style={[styles.modeChip, mode === m && styles.modeChipActive]}
              >
                <Ionicons name={m === "auto" ? "flash" : "call"} size={13} color={mode === m ? theme.colors.text : theme.colors.textMuted} />
                <Txt variant="caption" style={{ marginLeft: 6, color: mode === m ? theme.colors.text : theme.colors.textMuted }}>
                  {m === "auto" ? "AUTO QUEUE" : "MANUAL DIAL"}
                </Txt>
              </TouchableOpacity>
            ))}
          </View>

          {/* Live active call */}
          {activeCall && (
            <GlassCard style={styles.liveCard} glow>
              <View style={styles.liveTop}>
                <View style={styles.livePill}>
                  <View style={styles.liveDotAnim} />
                  <Txt variant="caption" style={{ color: theme.colors.success }}>LIVE CALL</Txt>
                </View>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>00:42</Txt>
              </View>

              <View style={styles.livePartyRow}>
                <View style={styles.partyBlock}>
                  {activeCall.ai_avatar && <Image source={{ uri: activeCall.ai_avatar }} style={styles.partyAvatar} />}
                  <Txt variant="bodyStrong" style={{ marginTop: 8 }} numberOfLines={1}>{activeCall.ai_name || "Maya"}</Txt>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted }}>AI EXECUTIVE</Txt>
                </View>

                <View style={styles.waveMid}>
                  <Waveform active bars={22} height={40} />
                  <Txt variant="caption" style={{ color: theme.colors.accent, marginTop: 6, textAlign: "center" }}>ENCRYPTED</Txt>
                </View>

                <View style={styles.partyBlock}>
                  <View style={styles.leadAvatarCircle}>
                    <Txt variant="h3" style={{ color: theme.colors.text }}>{(activeCall.name || "?").slice(0, 1)}</Txt>
                  </View>
                  <Txt variant="bodyStrong" style={{ marginTop: 8 }} numberOfLines={1}>{activeCall.name}</Txt>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{activeCall.phone}</Txt>
                </View>
              </View>

              {/* Controls */}
              <View style={styles.controls}>
                <ControlBtn icon="mic-off" label="Mute" testID="ctrl-mute" />
                <ControlBtn icon="git-network-outline" label="Transfer" testID="ctrl-transfer" />
                <ControlBtn icon="people-outline" label="Conference" testID="ctrl-conference" />
                <ControlBtn
                  icon={recording ? "radio-button-on" : "radio-button-off"}
                  label={recording ? "Recording" : "Record"}
                  active={recording}
                  onPress={() => setRecording((r) => !r)}
                  testID="ctrl-record"
                />
                <ControlBtn icon="calendar-outline" label="Callback" testID="ctrl-callback" />
                <ControlBtn icon="call" label="End" danger testID="ctrl-end" />
              </View>
            </GlassCard>
          )}

          {/* Emotion detection */}
          <View style={styles.sectionHeader}><Txt variant="caption">EMOTION DETECTION · REAL-TIME</Txt></View>
          <GlassCard>
            {EMOTIONS.map((e) => (
              <View key={e.label} style={styles.emoRow}>
                <Txt variant="label" style={{ width: 92, color: theme.colors.textDim }}>{e.label}</Txt>
                <View style={styles.emoTrack}>
                  <View style={[styles.emoFill, { width: `${e.value}%`, backgroundColor: e.color }]} />
                </View>
                <Txt variant="bodyStrong" style={{ width: 42, textAlign: "right", color: e.color }}>{e.value}%</Txt>
              </View>
            ))}
          </GlassCard>

          {/* AI Suggestions */}
          <View style={styles.sectionHeader}><Txt variant="caption">AI SUGGESTIONS · WHISPER</Txt></View>
          {SAMPLE_SUGGESTIONS.map((s, i) => (
            <GlassCard key={i} style={styles.suggestCard}>
              <View style={styles.suggestIcon}>
                <Ionicons name={s.icon} size={14} color={theme.colors.accent} />
              </View>
              <Txt variant="body" style={{ flex: 1, color: theme.colors.text }}>{s.text}</Txt>
            </GlassCard>
          ))}

          {/* Real-time transcript */}
          <View style={styles.sectionHeader}><Txt variant="caption">LIVE TRANSCRIPT</Txt></View>
          <GlassCard>
            {SAMPLE_TRANSCRIPT.map((line, i) => (
              <View key={i} style={[styles.transRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                <Txt variant="caption" style={{ color: line.speaker === "ai" ? theme.colors.accent : theme.colors.cyan, marginBottom: 4 }}>
                  {line.speaker === "ai" ? "MAYA" : (activeCall?.name || "LEAD").toUpperCase()} · {line.emotion.toUpperCase()}
                </Txt>
                <Txt variant="body" style={{ color: theme.colors.text }}>{line.text}</Txt>
              </View>
            ))}
          </GlassCard>

          {/* Queue */}
          <View style={styles.sectionHeader}>
            <Txt variant="caption">CALLING QUEUE · {queue.length} LEADS</Txt>
            <TouchableOpacity><Txt variant="label" style={{ color: theme.colors.accent }}>Pause</Txt></TouchableOpacity>
          </View>
          {queue.slice(1).map((q, i) => {
            const meta = STATUS_META[q.status] || STATUS_META.queued;
            return (
              <GlassCard key={q.id} style={styles.queueCard}>
                <View style={styles.queueLeft}>
                  <View style={styles.queuePos}>
                    <Txt variant="caption" style={{ color: theme.colors.textDim }}>#{i + 2}</Txt>
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Txt variant="bodyStrong" numberOfLines={1}>{q.name}</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textDim }} numberOfLines={1}>{q.phone}</Txt>
                  </View>
                </View>
                <View style={styles.queueRight}>
                  <View style={[styles.statusPill, { borderColor: `${meta.color}55`, backgroundColor: `${meta.color}18` }]}>
                    <Ionicons name={meta.icon} size={11} color={meta.color} />
                    <Txt variant="caption" style={{ color: meta.color, marginLeft: 6 }}>{meta.label}</Txt>
                  </View>
                  {q.retry_count > 0 && (
                    <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 4 }}>Retry {q.retry_count}/3</Txt>
                  )}
                </View>
              </GlassCard>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function ControlBtn({ icon, label, danger, active, onPress, testID }: any) {
  return (
    <TouchableOpacity testID={testID} onPress={onPress} style={styles.ctrl} activeOpacity={0.8}>
      <View style={[
        styles.ctrlBtn,
        danger && { backgroundColor: "rgba(244,63,94,0.14)", borderColor: "rgba(244,63,94,0.45)" },
        active && { backgroundColor: "rgba(244,63,94,0.14)", borderColor: "rgba(244,63,94,0.45)" },
      ]}>
        <Ionicons name={icon} size={17} color={danger || active ? theme.colors.danger : theme.colors.text} />
      </View>
      <Txt variant="caption" style={{ marginTop: 6, color: theme.colors.textMuted }}>{label}</Txt>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 },
  iconBtn: {
    width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  modeRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  modeChip: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 999, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  modeChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  liveCard: { paddingVertical: 22 },
  liveTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  livePill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(52,211,153,0.14)", paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, borderWidth: 1, borderColor: "rgba(52,211,153,0.28)",
  },
  liveDotAnim: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.success },
  livePartyRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  partyBlock: { alignItems: "center", width: 90 },
  partyAvatar: { width: 60, height: 60, borderRadius: 20 },
  leadAvatarCircle: {
    width: 60, height: 60, borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.colors.border,
  },
  waveMid: { flex: 1 },
  controls: { flexDirection: "row", justifyContent: "space-between", marginTop: 24 },
  ctrl: { alignItems: "center" },
  ctrlBtn: {
    width: 48, height: 48, borderRadius: 16,
    backgroundColor: theme.colors.surfaceGlass,
    borderWidth: 1, borderColor: theme.colors.border,
    alignItems: "center", justifyContent: "center",
  },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 28, marginBottom: 12 },
  emoRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  emoTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: theme.colors.surfaceGlass, overflow: "hidden" },
  emoFill: { height: "100%", borderRadius: 3 },
  suggestCard: {
    marginBottom: 8, flexDirection: "row", alignItems: "center", gap: 12,
    paddingVertical: 14,
  },
  suggestIcon: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: "rgba(106,123,255,0.14)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  transRow: { paddingVertical: 12 },
  queueCard: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8, paddingVertical: 14 },
  queueLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  queueRight: { alignItems: "flex-end" },
  queuePos: {
    width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  statusPill: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, borderWidth: 1,
  },
});
