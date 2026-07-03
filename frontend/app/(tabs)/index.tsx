import React, { useCallback, useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Image, Dimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme, money } from "@/src/theme";
import { api } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useCurrency, CURRENCY_LIST } from "@/src/context/CurrencyContext";

type Analytics = any;

export default function Dashboard() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const [data, setData] = useState<Analytics | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const cycleCurrency = () => {
    const idx = CURRENCY_LIST.indexOf(currency);
    setCurrency(CURRENCY_LIST[(idx + 1) % CURRENCY_LIST.length]);
  };

  const load = useCallback(async () => {
    try {
      const d = await api.analytics();
      setData(d);
    } catch (e) { console.log(e); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const firstName = (user?.name || "").split(" ")[0] || "Executive";

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          testID="dashboard-scroll"
          contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.accent} />}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>
                {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
              </Txt>
              <Txt variant="h2" style={{ marginTop: 4 }}>Hi, {firstName}</Txt>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.currencyChip} testID="dashboard-currency-chip" onPress={cycleCurrency}>
                <Txt variant="caption" style={{ color: theme.colors.text, letterSpacing: 1 }}>{currency}</Txt>
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconBtn} testID="dashboard-analytics-button" onPress={() => router.push("/analytics")}>
                <Ionicons name="stats-chart-outline" size={18} color={theme.colors.text} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.iconBtn} testID="dashboard-notifications-button">
                <Ionicons name="notifications-outline" size={18} color={theme.colors.text} />
                <View style={styles.notifDot} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Live AI Status hero */}
          <GlassCard style={styles.hero} glow>
            <View style={styles.heroTop}>
              <View style={styles.livePill}>
                <View style={styles.liveDot} />
                <Txt variant="caption" style={{ color: theme.colors.success }}>WORKFORCE ONLINE</Txt>
              </View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>
                {data?.ai_status?.online ?? 0}/{data?.ai_status?.total ?? 0} · LOAD {data?.ai_status?.load_percent ?? 0}%
              </Txt>
            </View>
            <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 6 }}>TODAY&apos;S REVENUE</Txt>
            <Txt variant="h1" style={styles.heroValue} testID="kpi-revenue">
              {data ? money(data.today.revenue, currency) : "—"}
            </Txt>
            <Txt variant="label" style={{ color: theme.colors.textDim }}>
              {data?.today?.running_calls ?? 0} live calls · {data?.today?.calls ?? 0} today
            </Txt>
            <View style={styles.heroWave}>
              <Waveform active bars={44} height={40} color={theme.colors.accent} />
            </View>
          </GlassCard>

          {/* KPI grid */}
          <View style={styles.kpiRow}>
            <KPI label="CALLS TODAY" value={data?.today?.calls ?? 0} icon="call" testID="kpi-calls-today" />
            <KPI label="RUNNING" value={data?.today?.running_calls ?? 0} icon="pulse" tint={theme.colors.emerald} testID="kpi-running-calls" />
          </View>
          <View style={styles.kpiRow}>
            <KPI label="QUALIFIED" value={data?.today?.qualified_leads ?? 0} icon="checkmark-circle" tint={theme.colors.cyan} testID="kpi-qualified" />
            <KPI label="MEETINGS" value={data?.today?.meetings_scheduled ?? 0} icon="calendar" tint={theme.colors.amber} testID="kpi-meetings" />
          </View>
          <View style={styles.kpiRow}>
            <KPI label="CONVERSION" value={`${data?.today?.conversion_rate ?? 0}%`} icon="trending-up" tint={theme.colors.success} testID="kpi-conversion" />
            <KPI label="TARGET" value={`${data?.daily_target?.percent ?? 0}%`} icon="flag" tint={theme.colors.accentAlt} testID="kpi-target" />
          </View>

          {/* Daily Target Progress */}
          <View style={styles.sectionHeader}>
            <Txt variant="caption">DAILY TARGET · CALLS</Txt>
            <Txt variant="label" style={{ color: theme.colors.accent }}>
              {data?.daily_target?.current ?? 0} / {data?.daily_target?.target ?? 250}
            </Txt>
          </View>
          <GlassCard>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={["#6A7BFF", "#22D3EE"]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[styles.progressFill, { width: `${data?.daily_target?.percent ?? 0}%` }]}
              />
            </View>
            <View style={styles.progressLabels}>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>0</Txt>
              <Txt variant="bodyStrong" style={{ color: theme.colors.text }}>{data?.daily_target?.percent ?? 0}% complete</Txt>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{data?.daily_target?.target ?? 250}</Txt>
            </View>
          </GlassCard>

          {/* Weekly Growth chart */}
          <View style={styles.sectionHeader}>
            <Txt variant="caption">WEEKLY GROWTH</Txt>
            <View style={styles.growthPill}>
              <Ionicons name="trending-up" size={11} color={theme.colors.success} />
              <Txt variant="caption" style={{ color: theme.colors.success, marginLeft: 4 }}>+{data?.weekly_growth?.growth_percent ?? 0}%</Txt>
            </View>
          </View>
          <GlassCard>
            <WeeklyChart data={data?.weekly_growth?.data ?? []} />
          </GlassCard>

          {/* Monthly Report */}
          <View style={styles.sectionHeader}><Txt variant="caption">MONTHLY REPORT</Txt></View>
          <GlassCard>
            <View style={styles.monthGrid}>
              <View style={styles.monthCell}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>REVENUE</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{data ? money(data.monthly_report.revenue, currency) : "—"}</Txt>
              </View>
              <View style={styles.monthCell}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>DEALS</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{data?.monthly_report?.deals_closed ?? 0}</Txt>
              </View>
              <View style={styles.monthCell}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>AVG DEAL</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{data ? money(data.monthly_report.avg_deal, currency) : "—"}</Txt>
              </View>
              <View style={styles.monthCell}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>GROWTH</Txt>
                <Txt variant="h3" style={{ marginTop: 4, color: theme.colors.success }}>+{data?.monthly_report?.growth_pct ?? 0}%</Txt>
              </View>
            </View>
          </GlassCard>

          {/* AI Employees Performance */}
          <View style={styles.sectionHeader}>
            <Txt variant="caption">AI EMPLOYEES · PERFORMANCE</Txt>
            <TouchableOpacity onPress={() => router.push("/(tabs)/employees")}>
              <Txt variant="label" style={{ color: theme.colors.accent }}>Manage</Txt>
            </TouchableOpacity>
          </View>
          {(data?.employees_performance ?? []).map((e: any) => (
            <GlassCard key={e.id} style={styles.empPerf}>
              <View style={styles.empHead}>
                <Image source={{ uri: e.avatar }} style={styles.empAvatar} />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt variant="bodyStrong" numberOfLines={1}>{e.name}</Txt>
                  <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>{e.role}</Txt>
                </View>
                <View style={styles.perfStats}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CALLS</Txt>
                  <Txt variant="bodyStrong">{e.calls_today}</Txt>
                </View>
                <View style={styles.perfStats}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CVR</Txt>
                  <Txt variant="bodyStrong" style={{ color: e.accent_color }}>{e.conversion_rate}%</Txt>
                </View>
              </View>
              <View style={styles.empBar}>
                <View style={[styles.empBarFill, { width: `${e.load_percent}%`, backgroundColor: e.accent_color }]} />
              </View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 6 }}>
                LOAD {e.load_percent}% · ACTIVE
              </Txt>
            </GlassCard>
          ))}

          {/* Live Activity Feed */}
          <View style={styles.sectionHeader}><Txt variant="caption">LIVE ACTIVITY FEED</Txt></View>
          <GlassCard padded={false}>
            {(data?.activity_feed ?? []).map((a: any, i: number) => (
              <View key={a.id} style={[styles.activityRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                <View style={styles.activityDotWrap}>
                  <View style={[styles.activityDot, { backgroundColor: a.type === "call" ? theme.colors.accent : theme.colors.cyan }]} />
                </View>
                {a.actor_avatar ? (
                  <Image source={{ uri: a.actor_avatar }} style={styles.activityAvatar} />
                ) : (
                  <View style={[styles.activityAvatar, { backgroundColor: theme.colors.surfaceElevated }]} />
                )}
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong" numberOfLines={1}>{a.actor}</Txt>
                  <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={2}>{a.message}</Txt>
                </View>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{a.minutes_ago}m</Txt>
              </View>
            ))}
          </GlassCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function KPI({ label, value, icon, tint = theme.colors.accent, testID }: { label: string; value: any; icon: any; tint?: string; testID?: string }) {
  return (
    <GlassCard testID={testID} style={styles.kpiCard}>
      <View style={styles.kpiTop}>
        <View style={[styles.kpiIcon, { backgroundColor: `${tint}22`, borderColor: `${tint}55` }]}>
          <Ionicons name={icon} size={14} color={tint} />
        </View>
        <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{label}</Txt>
      </View>
      <Txt variant="numeric" style={{ marginTop: 8 }}>{value}</Txt>
    </GlassCard>
  );
}

function WeeklyChart({ data }: { data: any[] }) {
  const width = Dimensions.get("window").width - 40 - 40; // screen - screen padding - card padding
  const max = Math.max(1, ...data.map((d) => d.calls));
  const barW = data.length ? (width - (data.length - 1) * 8) / data.length : 0;
  const chartH = 120;
  return (
    <View>
      <View style={{ height: chartH, flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
        {data.map((d) => {
          const h = (d.calls / max) * chartH;
          return (
            <View key={d.day} style={{ width: barW, alignItems: "center" }}>
              <LinearGradient
                colors={["#6A7BFF", "rgba(106,123,255,0.2)"]}
                style={{ width: "100%", height: h, borderRadius: 6 }}
              />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        {data.map((d) => (
          <View key={d.day + "l"} style={{ width: barW, alignItems: "center" }}>
            <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{d.day}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20 },
  headerActions: { flexDirection: "row", gap: 8, alignItems: "center" },
  currencyChip: {
    height: 42, paddingHorizontal: 14, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  iconBtn: {
    width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  notifDot: { position: "absolute", top: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.accent },
  hero: { marginBottom: 16, paddingVertical: 22 },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  livePill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(52,211,153,0.14)", paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, borderWidth: 1, borderColor: "rgba(52,211,153,0.28)",
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.success },
  heroValue: { fontSize: 44, letterSpacing: -2, marginBottom: 4 },
  heroWave: { marginTop: 18 },
  kpiRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  kpiCard: { flex: 1, paddingVertical: 18 },
  kpiTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  kpiIcon: { width: 26, height: 26, borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 28, marginBottom: 12 },
  progressTrack: { height: 10, borderRadius: 5, backgroundColor: theme.colors.surfaceGlass, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 5 },
  progressLabels: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
  growthPill: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 999, borderWidth: 1, borderColor: "rgba(52,211,153,0.35)", backgroundColor: "rgba(52,211,153,0.12)",
  },
  monthGrid: { flexDirection: "row", flexWrap: "wrap" },
  monthCell: { width: "50%", paddingVertical: 6 },
  empPerf: { marginBottom: 10, paddingVertical: 16 },
  empHead: { flexDirection: "row", alignItems: "center" },
  empAvatar: { width: 40, height: 40, borderRadius: 12 },
  perfStats: { marginLeft: 14, alignItems: "flex-end" },
  empBar: { height: 4, borderRadius: 2, backgroundColor: theme.colors.surfaceGlass, marginTop: 14, overflow: "hidden" },
  empBarFill: { height: "100%", borderRadius: 2 },
  activityRow: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12 },
  activityDotWrap: { width: 6, alignItems: "center" },
  activityDot: { width: 6, height: 6, borderRadius: 3 },
  activityAvatar: { width: 34, height: 34, borderRadius: 12 },
});
