import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Waveform from "@/src/components/Waveform";
import Txt from "@/src/components/Txt";
import { theme, stageMeta, money } from "@/src/theme";
import { api } from "@/src/api";

const STAGES = ["new", "qualified", "contacted", "site_visit", "closed"] as const;

export default function LeadDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<any | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const [d, e] = await Promise.all([api.lead(String(id)), api.employees()]);
      setData(d);
      setEmployees(e);
    })();
  }, [id]);

  const advance = async () => {
    if (!data) return;
    const idx = STAGES.indexOf(data.lead.stage);
    const next = STAGES[(idx + 1) % STAGES.length];
    const updated = await api.updateLead(data.lead.id, { stage: next });
    setData((d: any) => ({ ...d, lead: updated }));
  };

  if (!data) {
    return (
      <View style={styles.wrap}>
        <BackgroundGradient />
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={theme.colors.accent} />
        </SafeAreaView>
      </View>
    );
  }

  const lead = data.lead;
  const calls = data.calls || [];
  const emp = employees.find((e) => e.id === lead.assigned_ai);
  const meta = stageMeta[lead.stage];

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="lead-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>LEAD PROFILE</Txt>
          <View style={styles.iconBtn}>
            <Ionicons name="ellipsis-horizontal" size={18} color={theme.colors.text} />
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <GlassCard style={styles.hero}>
            <View style={[styles.stagePill, { backgroundColor: meta.bg, borderColor: meta.color + "55" }]}>
              <Txt variant="caption" style={{ color: meta.color }}>{meta.label.toUpperCase()}</Txt>
            </View>
            <Txt variant="h1" style={{ marginTop: 14 }}>{lead.name}</Txt>
            <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 6 }}>{lead.property_interest}</Txt>

            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>BUDGET</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{money(lead.budget || 0)}</Txt>
              </View>
              <View style={styles.divV} />
              <View style={styles.heroStat}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CALLS</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{calls.length}</Txt>
              </View>
              <View style={styles.divV} />
              <View style={styles.heroStat}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>STAGE</Txt>
                <Txt variant="h3" style={{ marginTop: 4, color: meta.color }}>{meta.label}</Txt>
              </View>
            </View>

            <TouchableOpacity
              testID="lead-advance-button"
              style={styles.advanceBtn}
              activeOpacity={0.9}
              onPress={advance}
            >
              <Ionicons name="arrow-forward-circle" size={16} color="#05060B" />
              <Txt variant="bodyStrong" style={{ color: "#05060B", marginLeft: 8 }}>Advance to next stage</Txt>
            </TouchableOpacity>
          </GlassCard>

          <View style={styles.actionRow}>
            <ActionBtn icon="call-outline" label="Call" testID="lead-action-call" />
            <ActionBtn icon="chatbubble-outline" label="Message" testID="lead-action-message" />
            <ActionBtn icon="mail-outline" label="Email" testID="lead-action-email" />
            <ActionBtn icon="calendar-outline" label="Meet" testID="lead-action-meet" />
          </View>

          <Txt variant="caption" style={styles.sectionLbl}>CONTACT</Txt>
          <GlassCard padded={false}>
            <ContactRow icon="call-outline" label={lead.phone} sub="Primary phone" />
            <Divider />
            <ContactRow icon="mail-outline" label={lead.email || "—"} sub="Email" />
          </GlassCard>

          {emp && (
            <>
              <Txt variant="caption" style={styles.sectionLbl}>ASSIGNED AI</Txt>
              <GlassCard style={styles.empCard}>
                <Image source={{ uri: emp.avatar }} style={styles.empImg} />
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Txt variant="h3">{emp.name}</Txt>
                  <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{emp.role}</Txt>
                  <View style={styles.empMeta}>
                    <Waveform active bars={12} height={18} />
                  </View>
                </View>
                <View style={styles.aiStatus}>
                  <Txt variant="caption" style={{ color: theme.colors.success }}>ACTIVE</Txt>
                </View>
              </GlassCard>
            </>
          )}

          <Txt variant="caption" style={styles.sectionLbl}>CALL HISTORY</Txt>
          {calls.length === 0 ? (
            <GlassCard><Txt variant="body">No calls yet with this lead.</Txt></GlassCard>
          ) : (
            calls.map((c: any) => (
              <TouchableOpacity key={c.id} onPress={() => router.push(`/call/${c.id}`)} activeOpacity={0.9}>
                <GlassCard style={styles.callCard}>
                  <View style={styles.callTop}>
                    <Txt variant="bodyStrong">Call · {c.sentiment.replace("_", " ")}</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textMuted }}>{Math.floor(c.duration_sec / 60)}:{(c.duration_sec % 60).toString().padStart(2, "0")}</Txt>
                  </View>
                  <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 4 }} numberOfLines={1}>
                    {c.transcript?.[0]?.text || "Transcript unavailable"}
                  </Txt>
                </GlassCard>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function ActionBtn({ icon, label, testID }: { icon: any; label: string; testID?: string }) {
  return (
    <TouchableOpacity testID={testID} style={styles.actionBtn} activeOpacity={0.85}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={18} color={theme.colors.text} />
      </View>
      <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 6 }}>{label}</Txt>
    </TouchableOpacity>
  );
}

function ContactRow({ icon, label, sub }: { icon: any; label: string; sub?: string }) {
  return (
    <View style={styles.contactRow}>
      <View style={styles.contactIcon}>
        <Ionicons name={icon} size={16} color={theme.colors.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong">{label}</Txt>
        {sub && <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{sub}</Txt>}
      </View>
    </View>
  );
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: theme.colors.border, marginHorizontal: 16 }} />;
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  hero: {},
  stagePill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  heroStats: { flexDirection: "row", alignItems: "center", marginTop: 20, marginBottom: 20 },
  heroStat: { flex: 1 },
  divV: { width: 1, height: 36, backgroundColor: theme.colors.border, marginHorizontal: 8 },
  advanceBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", paddingVertical: 14, borderRadius: 12,
  },
  actionRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  actionBtn: { alignItems: "center", flex: 1 },
  actionIcon: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
    alignItems: "center", justifyContent: "center",
  },
  sectionLbl: { marginTop: 24, marginBottom: 12, color: theme.colors.textMuted },
  contactRow: { flexDirection: "row", alignItems: "center", padding: 16, gap: 12 },
  contactIcon: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: theme.colors.surfaceGlass,
    borderWidth: 1, borderColor: theme.colors.border, alignItems: "center", justifyContent: "center",
  },
  empCard: { flexDirection: "row", alignItems: "center", gap: 4 },
  empImg: { width: 52, height: 52, borderRadius: 16 },
  empMeta: { marginTop: 8, width: 80 },
  aiStatus: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(52,211,153,0.35)", backgroundColor: "rgba(52,211,153,0.14)",
  },
  callCard: { marginBottom: 10 },
  callTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
