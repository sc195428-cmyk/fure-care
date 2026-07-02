import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, TextInput } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

type Slider = { key: string; label: string; min: number; max: number };

const CONTROLS: Slider[] = [
  { key: "speed", label: "Speed", min: 0.5, max: 1.5 },
  { key: "pitch", label: "Pitch", min: 0, max: 1 },
  { key: "warmth", label: "Warmth", min: 0, max: 1 },
  { key: "confidence", label: "Confidence", min: 0, max: 1 },
  { key: "pause_length", label: "Pause length", min: 0, max: 1 },
];

const EMOTIONS = ["warm", "confident", "empathetic", "urgent", "playful"];
const STYLES = ["luxury", "executive", "conversational", "authoritative", "friendly"];

const LANGUAGES = ["English", "Arabic", "Hindi", "Mandarin", "French", "Spanish", "German", "Japanese"];

export default function VoiceStudio() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [active, setActive] = useState<any | null>(null);
  const [testing, setTesting] = useState(false);
  const [testText, setTestText] = useState("Good afternoon — this is Maya from Future Care. It's my pleasure to speak with you.");
  const [emotion, setEmotion] = useState("warm");
  const [speakingStyle, setSpeakingStyle] = useState("luxury");
  const [langIdx, setLangIdx] = useState(0);
  const [tab, setTab] = useState<"library" | "clone" | "test">("library");

  const load = () => api.voiceProfiles().then((p) => {
    setProfiles(p);
    if (!active && p[0]) setActive(p[0]);
  }).catch(() => {});

  useEffect(() => { load(); }, []);

  const settings = active?.settings || { speed: 1, pitch: 0.5, warmth: 0.8, confidence: 0.75, pause_length: 0.3 };

  const updateSetting = (key: string, value: number) => {
    if (!active) return;
    const next = { ...active, settings: { ...settings, [key]: value } };
    setActive(next);
    setProfiles((prev) => prev.map((p) => (p.id === active.id ? next : p)));
  };

  const runTest = () => {
    setTesting(true);
    setTimeout(() => setTesting(false), 3200); // mocked playback
  };

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="voice-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>VOICE STUDIO</Txt>
          <View style={styles.iconBtn}><Ionicons name="cloud-upload-outline" size={18} color={theme.colors.text} /></View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <Txt variant="caption" style={{ color: theme.colors.accent }}>ELEVENLABS · VOICE CLONING</Txt>
          <Txt variant="h1" style={{ marginTop: 8, marginBottom: 4 }}>Voice Studio</Txt>
          <Txt variant="body" style={{ marginBottom: 20 }}>Upload authorized voice samples, clone identities, and generate multilingual voices with the same personality.</Txt>

          {/* Tabs */}
          <View style={styles.tabsRow}>
            {(["library", "clone", "test"] as const).map((t) => (
              <TouchableOpacity key={t} testID={`voice-tab-${t}`} onPress={() => setTab(t)} style={[styles.tabChip, tab === t && styles.tabChipActive]}>
                <Txt variant="caption" style={{ color: tab === t ? theme.colors.text : theme.colors.textMuted }}>{t.toUpperCase()}</Txt>
              </TouchableOpacity>
            ))}
          </View>

          {tab === "library" && (
            <>
              {profiles.map((p) => {
                const isActive = active?.id === p.id;
                return (
                  <TouchableOpacity key={p.id} testID={`voice-profile-${p.id}`} onPress={() => setActive(p)} activeOpacity={0.9}>
                    <GlassCard style={[styles.profileCard, isActive && styles.profileCardActive]}>
                      <View style={styles.profileHead}>
                        <View style={styles.voiceIcon}>
                          <Ionicons name="mic" size={16} color={theme.colors.accent} />
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Txt variant="bodyStrong">{p.name}</Txt>
                          <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{p.language} · {p.style} · {p.version}</Txt>
                        </View>
                        <View style={styles.qualityPill}>
                          <Txt variant="caption" style={{ color: theme.colors.success }}>Q{p.quality}</Txt>
                        </View>
                      </View>
                      <View style={styles.metaLine}>
                        <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{p.duration_min} min sample · Trained</Txt>
                      </View>
                    </GlassCard>
                  </TouchableOpacity>
                );
              })}
            </>
          )}

          {tab === "clone" && (
            <GlassCard>
              <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 8 }}>UPLOAD AUTHORIZED SAMPLE</Txt>
              <View style={styles.uploadZone}>
                <View style={styles.uploadIcon}>
                  <Ionicons name="cloud-upload-outline" size={22} color={theme.colors.accent} />
                </View>
                <Txt variant="bodyStrong" style={{ marginTop: 12 }}>Drop or record 3–10 minutes</Txt>
                <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 4, textAlign: "center" }}>WAV, MP3, M4A · Consented voices only</Txt>
                <View style={styles.uploadActions}>
                  <TouchableOpacity testID="voice-upload" style={styles.uploadBtn}>
                    <Ionicons name="folder-open-outline" size={14} color={theme.colors.text} />
                    <Txt variant="caption" style={{ color: theme.colors.text, marginLeft: 6 }}>UPLOAD</Txt>
                  </TouchableOpacity>
                  <TouchableOpacity testID="voice-record" style={styles.uploadBtn}>
                    <Ionicons name="mic" size={14} color={theme.colors.danger} />
                    <Txt variant="caption" style={{ color: theme.colors.danger, marginLeft: 6 }}>RECORD</Txt>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.stepRow}>
                <StepBadge n={1} label="Sample" done />
                <StepBadge n={2} label="Verify consent" done />
                <StepBadge n={3} label="Train model" />
                <StepBadge n={4} label="Deploy" />
              </View>
              <Txt variant="caption" style={{ color: theme.colors.textFaint, marginTop: 12, textAlign: "center" }}>MOCKED · REQUIRES ELEVENLABS API KEY</Txt>
            </GlassCard>
          )}

          {tab === "test" && (
            <>
              <GlassCard>
                <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 8 }}>TEST TEXT</Txt>
                <TextInput
                  testID="voice-test-input"
                  value={testText}
                  onChangeText={setTestText}
                  multiline
                  style={styles.testInput}
                  placeholderTextColor={theme.colors.textFaint}
                />

                <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 16, marginBottom: 8 }}>LANGUAGE</Txt>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {LANGUAGES.map((l, i) => (
                    <TouchableOpacity key={l} testID={`voice-lang-${l}`} onPress={() => setLangIdx(i)} style={[styles.miniChip, langIdx === i && styles.miniChipActive]}>
                      <Txt variant="caption" style={{ color: langIdx === i ? theme.colors.text : theme.colors.textDim }}>{l}</Txt>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <View style={{ marginTop: 20 }}>
                  <Waveform active={testing} bars={40} height={48} />
                </View>
                <TouchableOpacity
                  testID="voice-play-test"
                  onPress={runTest}
                  activeOpacity={0.9}
                  style={[styles.playBtn, testing && { opacity: 0.85 }]}
                >
                  <Ionicons name={testing ? "pause" : "play"} size={16} color="#05060B" />
                  <Txt variant="bodyStrong" style={{ color: "#05060B", marginLeft: 8 }}>{testing ? "Playing…" : "Generate & play"}</Txt>
                </TouchableOpacity>
                <Txt variant="caption" style={{ color: theme.colors.textFaint, marginTop: 12, textAlign: "center" }}>MOCKED · WIRE UP ELEVENLABS TTS TO STREAM AUDIO</Txt>
              </GlassCard>
            </>
          )}

          {/* Fine controls (always visible) */}
          <View style={styles.sectionHead}><Txt variant="caption">VOICE CONTROLS</Txt></View>
          <GlassCard>
            {CONTROLS.map((c) => (
              <SliderRow
                key={c.key}
                label={c.label}
                value={settings[c.key] ?? 0}
                onChange={(v) => updateSetting(c.key, v)}
              />
            ))}

            <View style={styles.subHead}><Txt variant="caption" style={{ color: theme.colors.textMuted }}>EMOTION</Txt></View>
            <View style={styles.chipWrap}>
              {EMOTIONS.map((e) => (
                <TouchableOpacity key={e} testID={`emo-${e}`} onPress={() => setEmotion(e)} style={[styles.miniChip, emotion === e && styles.miniChipActive]}>
                  <Txt variant="caption" style={{ color: emotion === e ? theme.colors.text : theme.colors.textDim }}>{e}</Txt>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.subHead}><Txt variant="caption" style={{ color: theme.colors.textMuted }}>SPEAKING STYLE</Txt></View>
            <View style={styles.chipWrap}>
              {STYLES.map((s) => (
                <TouchableOpacity key={s} testID={`style-${s}`} onPress={() => setSpeakingStyle(s)} style={[styles.miniChip, speakingStyle === s && styles.miniChipActive]}>
                  <Txt variant="caption" style={{ color: speakingStyle === s ? theme.colors.text : theme.colors.textDim }}>{s}</Txt>
                </TouchableOpacity>
              ))}
            </View>
          </GlassCard>

          {/* Version history */}
          <View style={styles.sectionHead}><Txt variant="caption">VERSION HISTORY</Txt></View>
          <GlassCard>
            {["v1.4 · production", "v1.3 · warmth +12%", "v1.2 · initial multilingual", "v1.0 · seed sample"].map((v, i) => (
              <View key={v} style={[styles.versionRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                <View style={[styles.versionDot, i === 0 && { backgroundColor: theme.colors.success }]} />
                <Txt variant="label" style={{ flex: 1, color: i === 0 ? theme.colors.text : theme.colors.textDim, marginLeft: 12 }}>{v}</Txt>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{["Today", "3d", "1w", "3w"][i]}</Txt>
              </View>
            ))}
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function SliderRow({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const [dragging, setDragging] = useState(false);
  return (
    <View style={styles.sliderRow}>
      <View style={styles.sliderHead}>
        <Txt variant="label" style={{ color: theme.colors.text }}>{label}</Txt>
        <Txt variant="caption" style={{ color: theme.colors.accent }}>{value.toFixed(2)}</Txt>
      </View>
      {/* Simple tap-to-set slider */}
      <View style={styles.sliderTrack} onStartShouldSetResponder={() => true}>
        <View style={[styles.sliderFill, { width: `${value * 100}%` }]} />
        <View style={[styles.sliderThumb, { left: `${value * 100}%` }]} />
      </View>
      <View style={styles.sliderCtrls}>
        <TouchableOpacity onPress={() => onChange(Math.max(0, value - 0.05))} style={styles.sliderCtrlBtn}>
          <Ionicons name="remove" size={14} color={theme.colors.text} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onChange(Math.min(1, value + 0.05))} style={styles.sliderCtrlBtn}>
          <Ionicons name="add" size={14} color={theme.colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function StepBadge({ n, label, done }: { n: number; label: string; done?: boolean }) {
  return (
    <View style={styles.stepBadge}>
      <View style={[styles.stepBadgeCircle, done && styles.stepBadgeCircleDone]}>
        {done ? <Ionicons name="checkmark" size={12} color={theme.colors.text} /> : <Txt variant="caption" style={{ color: theme.colors.textDim }}>{n}</Txt>}
      </View>
      <Txt variant="caption" style={{ color: done ? theme.colors.text : theme.colors.textMuted, marginTop: 6, textAlign: "center" }}>{label}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  tabsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  tabChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  tabChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  profileCard: { marginBottom: 10 },
  profileCardActive: { borderColor: theme.colors.accent },
  profileHead: { flexDirection: "row", alignItems: "center" },
  voiceIcon: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: "rgba(106,123,255,0.14)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  qualityPill: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(52,211,153,0.35)", backgroundColor: "rgba(52,211,153,0.12)",
  },
  metaLine: { marginTop: 12 },
  uploadZone: {
    padding: 26, borderRadius: 18, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.12)",
    borderStyle: "dashed", alignItems: "center", backgroundColor: theme.colors.surfaceGlass,
  },
  uploadIcon: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: "rgba(106,123,255,0.14)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  uploadActions: { flexDirection: "row", gap: 10, marginTop: 18 },
  uploadBtn: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  stepRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  stepBadge: { alignItems: "center", flex: 1 },
  stepBadgeCircle: {
    width: 26, height: 26, borderRadius: 13,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
    alignItems: "center", justifyContent: "center",
  },
  stepBadgeCircleDone: { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent },
  testInput: {
    color: theme.colors.text, fontSize: 14, padding: 14, borderRadius: 12,
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
    minHeight: 90, textAlignVertical: "top",
  },
  playBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", paddingVertical: 13, borderRadius: 12, marginTop: 16,
  },
  sectionHead: { marginTop: 24, marginBottom: 10 },
  sliderRow: { paddingVertical: 10 },
  sliderHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  sliderTrack: { height: 6, borderRadius: 3, backgroundColor: theme.colors.surfaceGlass, overflow: "visible", position: "relative" },
  sliderFill: { height: 6, borderRadius: 3, backgroundColor: theme.colors.accent },
  sliderThumb: {
    position: "absolute", top: -6, width: 18, height: 18, borderRadius: 9,
    backgroundColor: "#FFFFFF", marginLeft: -9,
    shadowColor: "#6A7BFF", shadowOpacity: 0.6, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
  },
  sliderCtrls: { flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 8 },
  sliderCtrlBtn: {
    width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  subHead: { marginTop: 18, marginBottom: 8 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  miniChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  miniChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  versionRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
  versionDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.textFaint },
});
