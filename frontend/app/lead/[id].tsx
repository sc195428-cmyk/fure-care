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
import { useCurrency } from "@/src/context/CurrencyContext";

const STAGES = ["new", "qualified", "contacted", "site_visit", "closed"] as const;
const TIMELINE_ICON: Record<string, any> = {
  created: "sparkles-outline",
  stage_change: "swap-vertical-outline",
  call: "call-outline",
  meeting: "calendar-outline",
  followup: "notifications-outline",
};

export default function LeadDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { currency } = useCurrency();
  const [memory, setMemory] = useState<any | null>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [tab, setTab] = useState<"overview" | "timeline" | "memory">("overview");

  const load = async () => {
    const [m, e] = await Promise.all([api.leadMemory(String(id)), api.employees()]);
    setMemory(m);
    setEmployees(e);
  };

  useEffect(() => { load(); }, [id]);

  const advance = async () => {
    if (!memory) return;
    const idx = STAGES.indexOf(memory.lead.stage);
    const next = STAGES[(idx + 1) % STAGES.length];
    await api.updateLead(memory.lead.id, { stage: next });
    await load();
  };

  const bookMeeting = async () => {
    if (!memory) return;
    const starts = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    await api.addMeeting(memory.lead.id, { starts_at: starts, title: "Private site visit", location: memory.lead.property_interest });
    await load();
  };

  const scheduleFollowup = async () => {
    if (!memory) return;
    const due = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    await api.addFollowup(memory.lead.id, { due_at: due, channel: "call", note: "Confirm interest and share brief" });
    await load();
  };

  if (!memory) {
    return (
      <View style={styles.wrap}>
        <BackgroundGradient />
        <SafeAreaView style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={theme.colors.accent} />
        </SafeAreaView>
      </View>
    );
  }

  const lead = memory.lead;
  const emp = employees.find((e) => e.id === lead.assigned_ai);
  const meta = stageMeta[lead.stage] || stageMeta.new;

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="lead-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>LEAD PROFILE</Txt>
          <View style={styles.iconBtn}><Ionicons name="ellipsis-horizontal" size={18} color={theme.colors.text} /></View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          {/* Hero */}
          <GlassCard style={styles.hero}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={[styles.stagePill, { backgroundColor: meta.bg, borderColor: meta.color + "55" }]}>
                <Txt variant="caption" style={{ color: meta.color }}>{meta.label.toUpperCase()}</Txt>
              </View>
              <View style={styles.scorePill}>
                <Txt variant="caption" style={{ color: theme.colors.accent }}>SCORE</Txt>
                <Txt variant="bodyStrong" style={{ color: theme.colors.accent, marginLeft: 6 }}>{lead.score ?? "—"}</Txt>
              </View>
            </View>
            <Txt variant="h1" style={{ marginTop: 14 }}>{lead.name}</Txt>
            <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 6 }}>{lead.property_interest}</Txt>

            <View style={styles.heroStats}>
              <View style={styles.heroStat}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>BUDGET</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{money(lead.budget || 0, currency)}</Txt>
              </View>
              <View style={styles.divV} />
              <View style={styles.heroStat}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>CALLS</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{memory.call_summaries.length}</Txt>
              </View>
              <View style={styles.divV} />
              <View style={styles.heroStat}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>MEETINGS</Txt>
                <Txt variant="h3" style={{ marginTop: 4 }}>{memory.meetings.length}</Txt>
              </View>
            </View>

            <TouchableOpacity testID="lead-advance-button" style={styles.advanceBtn} activeOpacity={0.9} onPress={advance}>
              <Ionicons name="arrow-forward-circle" size={16} color="#05060B" />
              <Txt variant="bodyStrong" style={{ color: "#05060B", marginLeft: 8 }}>Advance to next stage</Txt>
            </TouchableOpacity>
          </GlassCard>

          {/* Quick actions */}
          <View style={styles.actionRow}>
            <ActionBtn icon="call-outline" label="Call" testID="lead-action-call" />
            <ActionBtn icon="calendar-outline" label="Meet" testID="lead-action-meet" onPress={bookMeeting} />
            <ActionBtn icon="notifications-outline" label="Follow-up" testID="lead-action-followup" onPress={scheduleFollowup} />
            <ActionBtn icon="mail-outline" label="Email" testID="lead-action-email" />
          </View>

          {/* Tabs */}
          <View style={styles.tabsRow}>
            {(["overview", "timeline", "memory"] as const).map((t) => (
              <TouchableOpacity
                key={t}
                testID={`lead-tab-${t}`}
                onPress={() => setTab(t)}
                style={[styles.tabChip, tab === t && styles.tabChipActive]}
              >
                <Txt variant="caption" style={{ color: tab === t ? theme.colors.text : theme.colors.textMuted }}>{t.toUpperCase()}</Txt>
              </TouchableOpacity>
            ))}
          </View>

          {tab === "overview" && (
            <>
              <Txt variant="caption" style={styles.sectionLbl}>CONTACT</Txt>
              <GlassCard padded={false}>
                <ContactRow icon="call-outline" label={lead.phone} sub="Primary phone" />
                <Divider />
                <ContactRow icon="mail-outline" label={lead.email || "—"} sub="Email" />
                {!!lead.country && (<><Divider /><ContactRow icon="earth-outline" label={lead.country} sub={`Language · ${lead.language || "English"}`} /></>)}
              </GlassCard>

              {emp && (
                <>
                  <Txt variant="caption" style={styles.sectionLbl}>ASSIGNED AI</Txt>
                  <GlassCard style={styles.empCard}>
                    <Image source={{ uri: emp.avatar }} style={styles.empImg} />
                    <View style={{ flex: 1, marginLeft: 14 }}>
                      <Txt variant="h3">{emp.name}</Txt>
                      <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{emp.role}</Txt>
                      <View style={styles.empMeta}><Waveform active bars={12} height={18} /></View>
                    </View>
                    <View style={styles.aiStatus}>
                      <Txt variant="caption" style={{ color: theme.colors.success }}>ACTIVE</Txt>
                    </View>
                  </GlassCard>
                </>
              )}
            </>
          )}

          {tab === "timeline" && (
            <>
              <Txt variant="caption" style={styles.sectionLbl}>LIFETIME TIMELINE</Txt>
              {memory.timeline.length === 0 ? (
                <GlassCard><Txt variant="body">No events yet.</Txt></GlassCard>
              ) : memory.timeline.map((ev: any, i: number) => (
                <View key={i} style={styles.tlRow}>
                  <View style={styles.tlLeft}>
                    <View style={styles.tlIconWrap}>
                      <Ionicons name={TIMELINE_ICON[ev.type] || "ellipse-outline"} size={14} color={theme.colors.accent} />
                    </View>
                    {i < memory.timeline.length - 1 && <View style={styles.tlLine} />}
                  </View>
                  <GlassCard style={styles.tlCard}>
                    <View style={styles.tlHead}>
                      <Txt variant="bodyStrong">{ev.label}</Txt>
                      <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{formatDate(ev.at)}</Txt>
                    </View>
                    {!!ev.detail && <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 4 }}>{ev.detail}</Txt>}
                  </GlassCard>
                </View>
              ))}
            </>
          )}

          {tab === "memory" && (
            <>
              <Txt variant="caption" style={styles.sectionLbl}>PREFERENCES</Txt>
              <GlassCard>
                <View style={styles.prefGrid}>
                  <PrefCell label="BUDGET" value={money(memory.preferences.budget || 0, currency)} tint={theme.colors.accent} />
                  <PrefCell label="TIER" value={(memory.preferences.budget_bucket || "").toUpperCase()} tint={theme.colors.accentAlt} />
                  <PrefCell label="TYPE" value={memory.preferences.property_type || "—"} />
                  <PrefCell label="AREA" value={memory.preferences.area || "—"} />
                  <PrefCell label="LANGUAGE" value={memory.preferences.language || "—"} />
                  <PrefCell label="COUNTRY" value={memory.preferences.country || "—"} />
                </View>
                {!!memory.preferences.tags?.length && (
                  <View style={styles.tagRow}>
                    {memory.preferences.tags.map((t: string) => (
                      <View key={t} style={styles.tag}><Txt variant="caption" style={{ color: theme.colors.accent }}>{t}</Txt></View>
                    ))}
                  </View>
                )}
              </GlassCard>

              <Txt variant="caption" style={styles.sectionLbl}>CALL SUMMARIES</Txt>
              {memory.call_summaries.length === 0 ? (
                <GlassCard><Txt variant="body">No calls logged yet.</Txt></GlassCard>
              ) : memory.call_summaries.map((c: any) => (
                <TouchableOpacity key={c.id} onPress={() => router.push(`/call/${c.id}`)} activeOpacity={0.9}>
                  <GlassCard style={styles.callCard}>
                    <View style={styles.callHead}>
                      <Txt variant="bodyStrong">{(c.sentiment || "positive").replace("_", " ").toUpperCase()}</Txt>
                      <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{formatDur(c.duration_sec)} · {formatDate(c.started_at)}</Txt>
                    </View>
                    <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 6 }} numberOfLines={2}>{c.summary || "Transcript summary unavailable"}</Txt>
                  </GlassCard>
                </TouchableOpacity>
              ))}

              <Txt variant="caption" style={styles.sectionLbl}>MEETINGS</Txt>
              {memory.meetings.length === 0 ? (
                <GlassCard><Txt variant="body">No meetings booked.</Txt></GlassCard>
              ) : memory.meetings.map((m: any) => (
                <GlassCard key={m.id} style={styles.meetCard}>
                  <View style={styles.meetIcon}><Ionicons name="calendar" size={16} color={theme.colors.amber} /></View>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyStrong">{m.title}</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{formatDate(m.starts_at)}{!!m.location && ` · ${m.location}`}</Txt>
                  </View>
                </GlassCard>
              ))}

              <Txt variant="caption" style={styles.sectionLbl}>FOLLOW-UP SCHEDULE</Txt>
              {memory.followups.length === 0 ? (
                <GlassCard><Txt variant="body">No follow-ups scheduled.</Txt></GlassCard>
              ) : memory.followups.map((f: any) => (
                <GlassCard key={f.id} style={styles.meetCard}>
                  <View style={[styles.meetIcon, { backgroundColor: "rgba(106,123,255,0.14)", borderColor: "rgba(106,123,255,0.35)" }]}><Ionicons name="notifications" size={16} color={theme.colors.accent} /></View>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyStrong">{f.channel.toUpperCase()} · {formatDate(f.due_at)}</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{f.note}</Txt>
                  </View>
                  <View style={[styles.aiStatus, { backgroundColor: "rgba(251,191,36,0.14)", borderColor: "rgba(251,191,36,0.35)" }]}>
                    <Txt variant="caption" style={{ color: theme.colors.amber }}>{(f.status || "scheduled").toUpperCase()}</Txt>
                  </View>
                </GlassCard>
              ))}

              <Txt variant="caption" style={styles.sectionLbl}>CONVERSATION HISTORY</Txt>
              {memory.conversation_history.length === 0 ? (
                <GlassCard><Txt variant="body">No AI conversations logged.</Txt></GlassCard>
              ) : memory.conversation_history.slice(0, 5).map((c: any) => (
                <GlassCard key={c.id} style={styles.chatCard}>
                  <Txt variant="caption" style={{ color: theme.colors.cyan }}>YOU</Txt>
                  <Txt variant="body" style={{ marginTop: 4 }} numberOfLines={2}>{c.user_message}</Txt>
                  <View style={{ height: 10 }} />
                  <Txt variant="caption" style={{ color: theme.colors.accent }}>{c.provider?.toUpperCase() || "AI"} · {c.model || ""}</Txt>
                  <Txt variant="body" style={{ marginTop: 4, color: theme.colors.textDim }} numberOfLines={3}>{c.ai_reply}</Txt>
                </GlassCard>
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function ActionBtn({ icon, label, testID, onPress }: any) {
  return (
    <TouchableOpacity testID={testID} style={styles.actionBtn} activeOpacity={0.85} onPress={onPress}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={18} color={theme.colors.text} />
      </View>
      <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 6 }}>{label}</Txt>
    </TouchableOpacity>
  );
}

function ContactRow({ icon, label, sub }: any) {
  return (
    <View style={styles.contactRow}>
      <View style={styles.contactIcon}><Ionicons name={icon} size={16} color={theme.colors.text} /></View>
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong">{label}</Txt>
        {!!sub && <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{sub}</Txt>}
      </View>
    </View>
  );
}

function PrefCell({ label, value, tint = theme.colors.text }: any) {
  return (
    <View style={styles.prefCell}>
      <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{label}</Txt>
      <Txt variant="bodyStrong" style={{ marginTop: 4, color: tint }} numberOfLines={1}>{value}</Txt>
    </View>
  );
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: theme.colors.border, marginHorizontal: 16 }} />;
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch { return iso; }
}
function formatDur(sec?: number) {
  if (!sec) return "0:00";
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
  hero: {},
  stagePill: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  scorePill: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 999, borderWidth: 1, borderColor: "rgba(106,123,255,0.35)", backgroundColor: "rgba(106,123,255,0.12)",
  },
  heroStats: { flexDirection: "row", alignItems: "center", marginTop: 20, marginBottom: 20 },
  heroStat: { flex: 1 },
  divV: { width: 1, height: 36, backgroundColor: theme.colors.border, marginHorizontal: 8 },
  advanceBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF", paddingVertical: 14, borderRadius: 12 },
  actionRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  actionBtn: { alignItems: "center", flex: 1 },
  actionIcon: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
    alignItems: "center", justifyContent: "center",
  },
  tabsRow: { flexDirection: "row", gap: 8, marginTop: 24, marginBottom: 16 },
  tabChip: {
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  tabChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  sectionLbl: { marginTop: 20, marginBottom: 12, color: theme.colors.textMuted },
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
  tlRow: { flexDirection: "row", marginBottom: 8 },
  tlLeft: { alignItems: "center", width: 34, marginRight: 12 },
  tlIconWrap: {
    width: 34, height: 34, borderRadius: 12,
    backgroundColor: "rgba(106,123,255,0.10)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  tlLine: { width: 1, flex: 1, backgroundColor: theme.colors.border, marginTop: 6, minHeight: 16 },
  tlCard: { flex: 1 },
  tlHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  prefGrid: { flexDirection: "row", flexWrap: "wrap" },
  prefCell: { width: "50%", paddingVertical: 8 },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 },
  tag: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.35)", backgroundColor: "rgba(106,123,255,0.14)",
  },
  callCard: { marginBottom: 8 },
  callHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  meetCard: { flexDirection: "row", alignItems: "center", marginBottom: 8, paddingVertical: 14 },
  meetIcon: {
    width: 36, height: 36, borderRadius: 12, marginRight: 12,
    backgroundColor: "rgba(251,191,36,0.14)", borderWidth: 1, borderColor: "rgba(251,191,36,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  chatCard: { marginBottom: 8 },
});
