import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme, money, stageMeta } from "@/src/theme";
import { api } from "@/src/api";
import { useCurrency } from "@/src/context/CurrencyContext";

const STAGE_COLOR: Record<string, string> = {
  new: "#22D3EE",
  qualified: "#6A7BFF",
  contacted: "#FBBF24",
  site_visit: "#8B5CF6",
  closed: "#34D399",
};

export default function Analytics() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currency } = useCurrency();
  const [data, setData] = useState<any | null>(null);

  useEffect(() => {
    api.funnel().then(setData).catch(() => {});
  }, []);

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="analytics-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>ANALYTICS</Txt>
          <View style={styles.iconBtn}><Ionicons name="download-outline" size={18} color={theme.colors.text} /></View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <Txt variant="caption" style={{ color: theme.colors.accent }}>INTELLIGENCE</Txt>
          <Txt variant="h1" style={{ marginTop: 6, marginBottom: 20 }}>Analytics</Txt>

          {/* KPI band */}
          <View style={styles.kpiRow}>
            <KPI label="CONVERSION" value={`${data?.conversion_rate ?? 0}%`} icon="trending-up" tint={theme.colors.success} testID="analytics-conversion" />
            <KPI label="ANSWER RATE" value={`${data?.answer_rate ?? 0}%`} icon="call" tint={theme.colors.cyan} testID="analytics-answer-rate" />
          </View>
          <View style={styles.kpiRow}>
            <KPI label="PIPELINE" value={money(data?.revenue_pipeline?.total || 0, currency)} icon="cash" tint={theme.colors.accent} testID="analytics-pipeline" />
            <KPI label="CLOSED" value={data?.totals?.closed ?? 0} icon="checkmark-done" tint={theme.colors.emerald} testID="analytics-closed" />
          </View>

          {/* Funnel */}
          <View style={styles.sectionHead}><Txt variant="caption">LEAD FUNNEL · CUMULATIVE</Txt></View>
          <GlassCard>
            {(data?.funnel || []).map((step: any, i: number) => (
              <FunnelBar
                key={step.stage}
                stage={step.stage}
                label={step.label}
                count={step.count}
                max={data?.funnel?.[0]?.count || 1}
                isLast={i === (data?.funnel?.length ?? 0) - 1}
              />
            ))}
          </GlassCard>

          {/* Revenue pipeline by stage */}
          <View style={styles.sectionHead}><Txt variant="caption">REVENUE PIPELINE · BY STAGE</Txt></View>
          <GlassCard>
            {Object.entries(data?.revenue_pipeline?.by_stage || {}).map(([stage, value]) => {
              const meta = stageMeta[stage] || stageMeta.new;
              return (
                <View key={stage} style={styles.pipelineRow}>
                  <View style={{ width: 90 }}>
                    <Txt variant="label" style={{ color: meta.color, fontWeight: "700" }}>{meta.label}</Txt>
                  </View>
                  <View style={styles.pipeTrack}>
                    <View style={[styles.pipeFill, { width: `${percentOf(value as number, Object.values(data?.revenue_pipeline?.by_stage || {}) as number[])}%`, backgroundColor: meta.color }]} />
                  </View>
                  <Txt variant="bodyStrong" style={{ minWidth: 76, textAlign: "right" }}>{money(value as number, currency)}</Txt>
                </View>
              );
            })}
          </GlassCard>

          {/* Top AI Agent */}
          <View style={styles.sectionHead}><Txt variant="caption">TOP AI AGENT PERFORMANCE</Txt></View>
          {(data?.top_agents || []).map((a: any, i: number) => (
            <GlassCard key={a.id} style={styles.agentCard}>
              <View style={styles.rankBadge}>
                <Txt variant="bodyStrong" style={{ color: i === 0 ? theme.colors.accent : theme.colors.textDim }}>#{i + 1}</Txt>
              </View>
              <Image source={{ uri: a.avatar }} style={styles.agentAvatar} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt variant="bodyStrong" numberOfLines={1}>{a.name}</Txt>
                <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>{a.role}</Txt>
                <View style={styles.agentMetaRow}>
                  <MetaChip label="LEADS" value={a.assigned} />
                  <MetaChip label="MEETINGS" value={a.meetings} />
                  <MetaChip label="CLOSED" value={a.closed} tint={theme.colors.success} />
                </View>
              </View>
              <View style={styles.scoreBlock}>
                <Txt variant="caption" style={{ color: theme.colors.accent }}>SCORE</Txt>
                <Txt variant="numeric" style={{ fontSize: 22, color: a.accent_color }}>{a.score}</Txt>
              </View>
            </GlassCard>
          ))}

          {/* Source distribution */}
          <View style={styles.sectionHead}><Txt variant="caption">LEAD SOURCES</Txt></View>
          <GlassCard>
            {Object.entries(data?.source_distribution || {}).map(([src, count]) => (
              <View key={src} style={styles.srcRow}>
                <View style={styles.srcDot} />
                <Txt variant="label" style={{ flex: 1, color: theme.colors.text }}>{src.replace("_", " ").toUpperCase()}</Txt>
                <Txt variant="bodyStrong">{count as number}</Txt>
              </View>
            ))}
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function KPI({ label, value, icon, tint, testID }: any) {
  return (
    <GlassCard testID={testID} style={styles.kpiCard}>
      <View style={styles.kpiTop}>
        <View style={[styles.kpiIcon, { backgroundColor: `${tint}22`, borderColor: `${tint}55` }]}>
          <Ionicons name={icon} size={14} color={tint} />
        </View>
        <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{label}</Txt>
      </View>
      <Txt variant="numeric" style={{ marginTop: 8, fontSize: 28 }}>{value}</Txt>
    </GlassCard>
  );
}

function FunnelBar({ stage, label, count, max, isLast }: any) {
  const width = Math.max(0.14, count / max);
  const color = STAGE_COLOR[stage] || theme.colors.accent;
  return (
    <View style={styles.funnelWrap}>
      <View style={styles.funnelHead}>
        <Txt variant="bodyStrong">{label}</Txt>
        <Txt variant="bodyStrong" style={{ color }}>{count}</Txt>
      </View>
      <View style={styles.funnelTrack}>
        <LinearGradient
          colors={[color, `${color}55`]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.funnelFill, { width: `${width * 100}%` }]}
        />
      </View>
      {!isLast && <View style={styles.funnelDivider} />}
    </View>
  );
}

function MetaChip({ label, value, tint = theme.colors.textMuted }: any) {
  return (
    <View style={styles.metaChip}>
      <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{label}</Txt>
      <Txt variant="bodyStrong" style={{ color: tint, marginTop: 2 }}>{value}</Txt>
    </View>
  );
}

function percentOf(v: number, all: number[]) {
  const max = Math.max(1, ...all);
  return (v / max) * 100;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  kpiRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  kpiCard: { flex: 1, paddingVertical: 16 },
  kpiTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  kpiIcon: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  sectionHead: { marginTop: 24, marginBottom: 12 },
  funnelWrap: { paddingVertical: 6 },
  funnelHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  funnelTrack: { height: 12, borderRadius: 6, backgroundColor: theme.colors.surfaceGlass, overflow: "hidden" },
  funnelFill: { height: "100%", borderRadius: 6 },
  funnelDivider: { height: 1, backgroundColor: theme.colors.border, marginTop: 12 },
  pipelineRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 12 },
  pipeTrack: { flex: 1, height: 6, borderRadius: 3, backgroundColor: theme.colors.surfaceGlass, overflow: "hidden" },
  pipeFill: { height: "100%", borderRadius: 3 },
  agentCard: { flexDirection: "row", alignItems: "center", marginBottom: 10, paddingVertical: 16 },
  rankBadge: {
    width: 34, height: 34, borderRadius: 10,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
    alignItems: "center", justifyContent: "center",
  },
  agentAvatar: { width: 44, height: 44, borderRadius: 14, marginLeft: 10 },
  agentMetaRow: { flexDirection: "row", gap: 10, marginTop: 8 },
  metaChip: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
    minWidth: 68,
  },
  scoreBlock: { alignItems: "center", paddingHorizontal: 10 },
  srcRow: { flexDirection: "row", alignItems: "center", paddingVertical: 10, gap: 10 },
  srcDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.accent },
});
