import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Modal, ActivityIndicator } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

type Channel = "whatsapp" | "email";

export default function Automation() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [templates, setTemplates] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [pickerFor, setPickerFor] = useState<any | null>(null);
  const [sending, setSending] = useState<string | null>(null);

  const load = async () => {
    const [t, l, ls] = await Promise.all([
      api.templates(channel), api.automationLogs(channel), api.leads(),
    ]);
    setTemplates(t); setLogs(l); setLeads(ls);
  };

  useEffect(() => { load(); }, [channel]);

  const send = async (leadId: string) => {
    if (!pickerFor) return;
    setSending(pickerFor.id);
    try {
      await api.sendAutomation(pickerFor.id, leadId, channel);
      await load();
    } catch {}
    setSending(null);
    setPickerFor(null);
  };

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <TouchableOpacity testID="automation-back" style={styles.iconBtn} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </TouchableOpacity>
          <Txt variant="caption" style={{ color: theme.colors.textMuted }}>AUTOMATION</Txt>
          <View style={styles.iconBtn}><Ionicons name="add" size={20} color={theme.colors.text} /></View>
        </View>

        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 40 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <Txt variant="caption" style={{ color: theme.colors.accent }}>OUTBOUND</Txt>
          <Txt variant="h1" style={{ marginTop: 6, marginBottom: 12 }}>Automation</Txt>
          <Txt variant="body" style={{ marginBottom: 20 }}>
            Brochures, quotes, reminders and follow-ups — dispatched by your AI workforce, on your rules.
          </Txt>

          {/* Channel switch */}
          <View style={styles.channelRow}>
            {(["whatsapp", "email"] as const).map((c) => (
              <TouchableOpacity key={c} testID={`channel-${c}`} onPress={() => setChannel(c)} style={[styles.channelChip, channel === c && styles.channelChipActive]}>
                <Ionicons name={c === "whatsapp" ? "logo-whatsapp" : "mail-outline"} size={14} color={channel === c ? theme.colors.text : theme.colors.textMuted} />
                <Txt variant="caption" style={{ marginLeft: 8, color: channel === c ? theme.colors.text : theme.colors.textMuted }}>
                  {c === "whatsapp" ? "WHATSAPP" : "EMAIL"}
                </Txt>
              </TouchableOpacity>
            ))}
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <StatCard label="TEMPLATES" value={templates.length} icon="albums-outline" />
            <StatCard label="SENT · WEEK" value={logs.length} icon="paper-plane-outline" tint={theme.colors.emerald} />
            <StatCard label="DELIVERY" value="99%" icon="checkmark-done-outline" tint={theme.colors.cyan} />
          </View>

          {/* Templates */}
          <View style={styles.sectionHead}><Txt variant="caption">TEMPLATES</Txt></View>
          {templates.map((t) => (
            <GlassCard key={t.id} style={styles.tplCard}>
              <View style={styles.tplHead}>
                <View style={styles.tplIcon}><Ionicons name={t.icon} size={16} color={theme.colors.accent} /></View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt variant="bodyStrong">{t.name}</Txt>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 2 }}>
                    Trigger · {t.trigger.replace(/_/g, " ").toUpperCase()}
                  </Txt>
                </View>
                <TouchableOpacity
                  testID={`send-${t.id}`}
                  onPress={() => setPickerFor(t)}
                  style={styles.sendBtn}
                  activeOpacity={0.9}
                >
                  {sending === t.id ? (
                    <ActivityIndicator size="small" color={theme.colors.accent} />
                  ) : (
                    <>
                      <Ionicons name="paper-plane" size={12} color={theme.colors.accent} />
                      <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 6 }}>SEND</Txt>
                    </>
                  )}
                </TouchableOpacity>
              </View>
              {!!t.subject && (
                <View style={styles.subjBox}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 4 }}>SUBJECT</Txt>
                  <Txt variant="label" style={{ color: theme.colors.text }} numberOfLines={1}>{t.subject}</Txt>
                </View>
              )}
              <View style={styles.bodyBox}>
                <Txt variant="body" style={{ color: theme.colors.textDim, lineHeight: 20 }} numberOfLines={4}>{t.body}</Txt>
              </View>
            </GlassCard>
          ))}

          {/* Logs */}
          <View style={styles.sectionHead}><Txt variant="caption">RECENT ACTIVITY</Txt></View>
          {logs.length === 0 ? (
            <GlassCard><Txt variant="body">No automation events yet. Tap SEND on a template to dispatch.</Txt></GlassCard>
          ) : logs.slice(0, 15).map((l) => (
            <GlassCard key={l.id} style={styles.logCard}>
              <View style={styles.logHead}>
                <View style={styles.logIcon}>
                  <Ionicons name={l.channel === "whatsapp" ? "logo-whatsapp" : "mail"} size={13} color={theme.colors.success} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong" numberOfLines={1}>{l.template_name}</Txt>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 2 }}>
                    to {l.lead_name} · {formatTime(l.sent_at)}
                  </Txt>
                </View>
                <View style={styles.deliveredPill}>
                  <Txt variant="caption" style={{ color: theme.colors.success }}>{l.status.toUpperCase()}</Txt>
                </View>
              </View>
            </GlassCard>
          ))}

          <Txt variant="caption" style={styles.mock}>
            MOCKED · WIRE UP TWILIO / META WABA (WHATSAPP) AND SENDGRID / RESEND (EMAIL) IN INTEGRATIONS
          </Txt>
        </ScrollView>

        {/* Lead picker */}
        <Modal visible={!!pickerFor} animationType="slide" transparent onRequestClose={() => setPickerFor(null)}>
          <View style={styles.modalWrap}>
            <View style={styles.modalBackdrop} onTouchEnd={() => setPickerFor(null)} />
            <View style={styles.modalPanel}>
              <View style={styles.modalHandle} />
              <View style={styles.modalHead}>
                <Txt variant="h2">Select recipient</Txt>
                <TouchableOpacity onPress={() => setPickerFor(null)}><Ionicons name="close" size={22} color={theme.colors.textDim} /></TouchableOpacity>
              </View>
              <Txt variant="label" style={{ color: theme.colors.textDim, marginBottom: 12 }}>
                Send &ldquo;{pickerFor?.name}&rdquo; via {channel === "whatsapp" ? "WhatsApp" : "email"}
              </Txt>
              <ScrollView style={{ maxHeight: 400 }}>
                {leads.map((l) => (
                  <TouchableOpacity key={l.id} testID={`pick-${l.id}`} onPress={() => send(l.id)} style={styles.pickRow}>
                    <View style={{ flex: 1 }}>
                      <Txt variant="bodyStrong" numberOfLines={1}>{l.name}</Txt>
                      <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>
                        {channel === "whatsapp" ? l.phone : (l.email || "no email")}
                      </Txt>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={theme.colors.textFaint} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

function StatCard({ label, value, icon, tint = theme.colors.accent }: any) {
  return (
    <GlassCard style={styles.stat}>
      <View style={styles.statTop}>
        <View style={[styles.statIcon, { backgroundColor: `${tint}22`, borderColor: `${tint}55` }]}>
          <Ionicons name={icon} size={13} color={tint} />
        </View>
      </View>
      <Txt variant="numeric" style={{ fontSize: 24, marginTop: 8 }}>{value}</Txt>
      <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 4 }}>{label}</Txt>
    </GlassCard>
  );
}

function formatTime(iso?: string) {
  if (!iso) return "";
  try { return new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); } catch { return ""; }
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 4 },
  channelRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  channelChip: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 999, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  channelChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  statsRow: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, paddingVertical: 14 },
  statTop: { flexDirection: "row" },
  statIcon: { width: 24, height: 24, borderRadius: 8, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  sectionHead: { marginTop: 24, marginBottom: 12 },
  tplCard: { marginBottom: 10 },
  tplHead: { flexDirection: "row", alignItems: "center" },
  tplIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: "rgba(106,123,255,0.14)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  sendBtn: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 999, borderWidth: 1, borderColor: "rgba(106,123,255,0.4)", backgroundColor: "rgba(106,123,255,0.12)",
    minWidth: 76, justifyContent: "center",
  },
  subjBox: { marginTop: 14 },
  bodyBox: {
    marginTop: 10, padding: 12, borderRadius: 12,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  logCard: { marginBottom: 8, paddingVertical: 14 },
  logHead: { flexDirection: "row", alignItems: "center" },
  logIcon: {
    width: 32, height: 32, borderRadius: 10, marginRight: 12,
    backgroundColor: "rgba(52,211,153,0.14)", borderWidth: 1, borderColor: "rgba(52,211,153,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  deliveredPill: {
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(52,211,153,0.35)", backgroundColor: "rgba(52,211,153,0.14)",
  },
  mock: { textAlign: "center", marginTop: 24, color: theme.colors.textFaint },
  // Modal
  modalWrap: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(5,6,11,0.7)" },
  modalPanel: {
    backgroundColor: "#0A0B14", borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, maxHeight: "80%",
    borderTopWidth: 1, borderColor: theme.colors.border,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.colors.border, alignSelf: "center", marginBottom: 14 },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  pickRow: {
    flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 14,
    borderRadius: 12, backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
    marginBottom: 8,
  },
});
