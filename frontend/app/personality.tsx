import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

export default function PersonalityStudio() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [maya, setMaya] = useState<any | null>(null);
  const [langIdx, setLangIdx] = useState(0);

  useEffect(() => {
    api.maya().then(setMaya).catch(() => {});
  }, []);

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="personality-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>PERSONALITY STUDIO</Txt>
          <View style={styles.iconBtn}><Ionicons name="ellipsis-horizontal" size={18} color={theme.colors.text} /></View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          {/* Hero */}
          <GlassCard style={styles.hero} glow>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              {maya?.avatar && <Image source={{ uri: maya.avatar }} style={styles.avatar} />}
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Txt variant="caption" style={{ color: theme.colors.accent }}>SIGNATURE AI</Txt>
                <Txt variant="h1" style={{ fontSize: 32, marginTop: 4 }}>{maya?.name || "Maya"}</Txt>
                <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 4 }}>{maya?.role}</Txt>
              </View>
              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <Txt variant="caption" style={{ color: theme.colors.success }}>ACTIVE</Txt>
              </View>
            </View>
            <Txt variant="body" style={{ marginTop: 18, lineHeight: 22 }}>{maya?.tagline}</Txt>
            <View style={{ marginTop: 18 }}>
              <Waveform active bars={40} height={36} color={theme.colors.accent} />
            </View>
          </GlassCard>

          {/* Behaviors */}
          <View style={styles.sectionHead}><Txt variant="caption">BEHAVIOR TRAITS</Txt></View>
          <GlassCard>
            {(maya?.behaviors || []).map((b: any) => (
              <View key={b.trait} style={styles.traitRow}>
                <Txt variant="label" style={{ color: theme.colors.text, flex: 1 }}>{b.trait}</Txt>
                <View style={styles.traitTrack}>
                  <View style={[styles.traitFill, { width: `${b.level}%` }]} />
                </View>
                <Txt variant="bodyStrong" style={{ width: 42, textAlign: "right", color: theme.colors.accent }}>{b.level}</Txt>
              </View>
            ))}
          </GlassCard>

          {/* Languages */}
          <View style={styles.sectionHead}>
            <Txt variant="caption">LANGUAGES · SAME IDENTITY</Txt>
            <Txt variant="label" style={{ color: theme.colors.accent }}>{maya?.languages?.length ?? 0} supported</Txt>
          </View>
          <GlassCard>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {(maya?.languages || []).map((l: string, i: number) => (
                <TouchableOpacity
                  key={l}
                  testID={`lang-${l}`}
                  onPress={() => setLangIdx(i)}
                  style={[styles.langChip, langIdx === i && styles.langChipActive]}
                >
                  <Txt variant="caption" style={{ color: langIdx === i ? theme.colors.text : theme.colors.textDim }}>{l}</Txt>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <Txt variant="label" style={{ marginTop: 14, color: theme.colors.textDim, lineHeight: 20 }}>
              Maya maintains identical warmth, cadence and personality across every language. Voice tone, pause length and confidence are preserved.
            </Txt>
          </GlassCard>

          {/* Signature phrases */}
          <View style={styles.sectionHead}><Txt variant="caption">SIGNATURE PHRASES</Txt></View>
          {(maya?.signature_phrases || []).map((p: string, i: number) => (
            <GlassCard key={i} style={styles.phraseCard}>
              <Ionicons name="chatbubble-ellipses-outline" size={14} color={theme.colors.accent} />
              <Txt variant="body" style={{ flex: 1, marginLeft: 10, color: theme.colors.text, fontStyle: "italic" }}>&ldquo;{p}&rdquo;</Txt>
            </GlassCard>
          ))}

          {/* System prompt preview */}
          <View style={styles.sectionHead}><Txt variant="caption">CORE DIRECTIVE</Txt></View>
          <GlassCard>
            <Txt variant="body" style={{ lineHeight: 22, color: theme.colors.textDim }}>{maya?.system_prompt}</Txt>
          </GlassCard>

          {/* CTA to call flow */}
          <TouchableOpacity
            testID="personality-view-flow"
            onPress={() => router.push("/call-flow")}
            activeOpacity={0.85}
            style={{ marginTop: 24 }}
          >
            <GlassCard style={styles.ctaCard}>
              <View style={styles.ctaIcon}>
                <Ionicons name="git-branch-outline" size={18} color={theme.colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong">View 11-step call flow</Txt>
                <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>Greeting → CRM update → Follow-up</Txt>
              </View>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.textFaint} />
            </GlassCard>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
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
  hero: { paddingVertical: 22 },
  avatar: { width: 72, height: 72, borderRadius: 22 },
  livePill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(52,211,153,0.14)", paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, borderWidth: 1, borderColor: "rgba(52,211,153,0.28)",
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.success },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 24, marginBottom: 12 },
  traitRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, gap: 12 },
  traitTrack: { width: 110, height: 6, borderRadius: 3, backgroundColor: theme.colors.surfaceGlass, overflow: "hidden" },
  traitFill: { height: "100%", borderRadius: 3, backgroundColor: theme.colors.accent },
  langChip: {
    height: 34, flexShrink: 0, paddingHorizontal: 14, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
    alignItems: "center", justifyContent: "center",
  },
  langChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  phraseCard: { flexDirection: "row", alignItems: "flex-start", marginBottom: 8, paddingVertical: 16 },
  ctaCard: { flexDirection: "row", alignItems: "center", padding: 16 },
  ctaIcon: {
    width: 40, height: 40, borderRadius: 12, marginRight: 12,
    backgroundColor: "rgba(106,123,255,0.14)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
});
