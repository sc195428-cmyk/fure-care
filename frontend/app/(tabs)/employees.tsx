import React, { useEffect, useState, useCallback } from "react";
import { View, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, RefreshControl } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

const MODEL_OPTIONS = [
  { key: "anthropic", model: "claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
  { key: "openai", model: "gpt-5.2", label: "GPT-5.2" },
  { key: "gemini", model: "gemini-3.1-pro-preview", label: "Gemini 3 Pro" },
];

export default function Employees() {
  const insets = useSafeAreaInsets();
  const [employees, setEmployees] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [modelIdx, setModelIdx] = useState(0);
  const [asking, setAsking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const list = await api.employees();
    setEmployees(list);
    if (!selected && list.length) setSelected(list[0]);
  }, [selected]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, []);

  const runPrompt = async () => {
    if (!selected) return;
    const question = prompt.trim() || `Draft a warm follow-up for a prospect who inquired about a luxury property.`;
    setAsking(true);
    setReply(null);
    try {
      const m = MODEL_OPTIONS[modelIdx];
      const r = await api.chat({ message: question, ai_employee_id: selected.id, provider: m.key, model: m.model });
      setReply(r.reply);
    } catch (e: any) {
      setReply(`Error: ${e.message}`);
    } finally {
      setAsking(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={theme.colors.accent} />}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>AI WORKFORCE</Txt>
              <Txt variant="h2" style={{ marginTop: 4 }}>Your AI Executives</Txt>
            </View>
            <View style={styles.iconBtn}>
              <Ionicons name="hardware-chip-outline" size={18} color={theme.colors.text} />
            </View>
          </View>

          <Txt variant="body" style={{ marginBottom: 20 }}>
            Trained like your best sales team. Deploy, monitor and orchestrate — all in real time.
          </Txt>

          {/* Grid */}
          <View style={styles.grid}>
            {employees.map((e) => {
              const active = selected?.id === e.id;
              return (
                <TouchableOpacity
                  key={e.id}
                  testID={`employee-card-${e.id}`}
                  onPress={() => { setSelected(e); setReply(null); }}
                  activeOpacity={0.9}
                  style={styles.gridItem}
                >
                  <GlassCard style={[styles.empCard, active && styles.empCardActive]} padded={false}>
                    <Image source={{ uri: e.avatar }} style={styles.empImg} />
                    <View style={styles.empOverlay} />
                    <View style={styles.empBody}>
                      <View style={styles.empHeader}>
                        <View style={styles.statusDot} />
                        <Txt variant="caption" style={{ color: theme.colors.success }}>ACTIVE</Txt>
                      </View>
                      <Txt variant="h3" numberOfLines={1}>{e.name}</Txt>
                      <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>{e.role}</Txt>
                      <View style={styles.empMetrics}>
                        <View>
                          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CALLS</Txt>
                          <Txt variant="bodyStrong">{e.calls_handled.toLocaleString()}</Txt>
                        </View>
                        <View>
                          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CVR</Txt>
                          <Txt variant="bodyStrong" style={{ color: e.accent_color }}>{e.conversion_rate}%</Txt>
                        </View>
                      </View>
                    </View>
                  </GlassCard>
                </TouchableOpacity>
              );
            })}
          </View>

          {selected && (
            <>
              <View style={styles.sectionHeader}>
                <Txt variant="caption">DIRECT BRIEF · {selected.name.toUpperCase()}</Txt>
              </View>

              <GlassCard style={styles.chatCard}>
                <Txt variant="label" style={{ marginBottom: 8, color: theme.colors.textDim }}>{selected.specialty}</Txt>

                <View style={styles.modelRow}>
                  {MODEL_OPTIONS.map((m, i) => (
                    <TouchableOpacity
                      key={m.model}
                      testID={`model-chip-${m.key}`}
                      onPress={() => setModelIdx(i)}
                      style={[styles.modelChip, modelIdx === i && styles.modelChipActive]}
                    >
                      <Txt variant="caption" style={{ color: modelIdx === i ? theme.colors.text : theme.colors.textMuted }}>
                        {m.label}
                      </Txt>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity
                  testID="prompt-suggestion-followup"
                  style={styles.suggest}
                  onPress={() => setPrompt("Draft a warm follow-up to a prospect who inquired about Obsidian Ridge Estate 3 days ago.")}
                >
                  <Ionicons name="sparkles-outline" size={14} color={theme.colors.accent} />
                  <Txt variant="label" style={{ marginLeft: 8, color: theme.colors.textDim, flex: 1 }} numberOfLines={2}>
                    Draft a warm follow-up to a prospect who inquired about Obsidian Ridge Estate 3 days ago.
                  </Txt>
                </TouchableOpacity>

                <TouchableOpacity
                  testID="prompt-suggestion-qualify"
                  style={styles.suggest}
                  onPress={() => setPrompt("Qualify a lead: $12M budget, wants oceanfront, timeline 60 days. Ask 3 pointed questions.")}
                >
                  <Ionicons name="sparkles-outline" size={14} color={theme.colors.accent} />
                  <Txt variant="label" style={{ marginLeft: 8, color: theme.colors.textDim, flex: 1 }} numberOfLines={2}>
                    Qualify a lead: $12M budget, wants oceanfront, timeline 60 days. Ask 3 pointed questions.
                  </Txt>
                </TouchableOpacity>

                <TouchableOpacity
                  testID="run-ai-button"
                  style={[styles.runBtn, asking && { opacity: 0.7 }]}
                  onPress={runPrompt}
                  disabled={asking}
                  activeOpacity={0.9}
                >
                  {asking ? (
                    <ActivityIndicator color="#05060B" />
                  ) : (
                    <>
                      <Ionicons name="play" size={14} color="#05060B" />
                      <Txt variant="bodyStrong" style={{ color: "#05060B", marginLeft: 8 }}>Run AI</Txt>
                    </>
                  )}
                </TouchableOpacity>

                {asking && (
                  <View style={{ marginTop: 20 }}>
                    <Waveform active bars={30} height={36} />
                    <Txt variant="label" style={{ textAlign: "center", marginTop: 8, color: theme.colors.textMuted }}>
                      {selected.name} is thinking…
                    </Txt>
                  </View>
                )}

                {reply && (
                  <View style={styles.replyBox} testID="ai-reply">
                    <Txt variant="caption" style={{ color: theme.colors.accent, marginBottom: 8 }}>
                      {selected.name.toUpperCase()} · {MODEL_OPTIONS[modelIdx].label}
                    </Txt>
                    <Txt variant="body" style={{ color: theme.colors.text, lineHeight: 22 }}>{reply}</Txt>
                  </View>
                )}
              </GlassCard>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 8 },
  iconBtn: {
    width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 4 },
  gridItem: { width: "48.5%" },
  empCard: { overflow: "hidden", height: 240, borderRadius: 24 },
  empCardActive: { borderColor: "rgba(106,123,255,0.55)" },
  empImg: { position: "absolute", top: 0, left: 0, right: 0, height: 130 },
  empOverlay: {
    position: "absolute", top: 0, left: 0, right: 0, height: 130,
    backgroundColor: "rgba(5,6,11,0.35)",
  },
  empBody: { position: "absolute", left: 0, right: 0, bottom: 0, padding: 14 },
  empHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.success },
  empMetrics: {
    flexDirection: "row", justifyContent: "space-between", marginTop: 12,
    paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  sectionHeader: { marginTop: 32, marginBottom: 12 },
  chatCard: {},
  modelRow: { flexDirection: "row", gap: 8, marginTop: 8, marginBottom: 16 },
  modelChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  modelChipActive: { backgroundColor: theme.colors.accentSoft, borderColor: theme.colors.accent },
  suggest: {
    flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 14,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
    marginBottom: 10,
  },
  runBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", paddingVertical: 14, borderRadius: 12, marginTop: 6,
  },
  replyBox: {
    marginTop: 18, padding: 16, borderRadius: 16,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: "rgba(106,123,255,0.06)",
  },
});
