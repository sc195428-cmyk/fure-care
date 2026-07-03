import React, { useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, TextInput, Switch, ActivityIndicator } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

export default function Settings() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [data, setData] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.settings().then(setData).catch(() => {});
  }, []);

  const patch = async (section: string, next: any) => {
    if (!data) return;
    const updated = { ...data, [section]: next };
    setData(updated);
    setSaving(true);
    try { await api.updateSettings({ [section]: next }); } catch {}
    setSaving(false);
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/onboarding");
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

  const { company, business_hours, calling_rules, languages, voice_defaults, security, api_keys, integrations, backup, rbac } = data;

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>WORKSPACE</Txt>
              <Txt variant="h2" style={{ marginTop: 4 }}>Settings</Txt>
            </View>
            {saving && <ActivityIndicator color={theme.colors.accent} size="small" />}
          </View>

          {/* Company profile */}
          <SectionTitle icon="business-outline" title="Company Profile" />
          <GlassCard>
            <Field label="COMPANY NAME" value={company.name} onChange={(v) => patch("company", { ...company, name: v })} testID="settings-company-name" />
            <Field label="TAGLINE" value={company.tagline} onChange={(v) => patch("company", { ...company, tagline: v })} testID="settings-tagline" />
            <View style={styles.row}>
              <View style={{ flex: 1 }}><Field label="WEBSITE" value={company.website} onChange={(v) => patch("company", { ...company, website: v })} testID="settings-website" /></View>
              <View style={{ flex: 1 }}><Field label="TIMEZONE" value={company.timezone} onChange={(v) => patch("company", { ...company, timezone: v })} testID="settings-timezone" /></View>
            </View>
            <View style={styles.row}>
              <View style={{ flex: 1 }}><Field label="EMAIL" value={company.email} onChange={(v) => patch("company", { ...company, email: v })} testID="settings-email" /></View>
              <View style={{ flex: 1 }}><Field label="PHONE" value={company.phone} onChange={(v) => patch("company", { ...company, phone: v })} testID="settings-phone" /></View>
            </View>
            <Field label="ADDRESS" value={company.address} onChange={(v) => patch("company", { ...company, address: v })} testID="settings-address" />
          </GlassCard>

          {/* Business hours */}
          <SectionTitle icon="time-outline" title="Business Hours" />
          <GlassCard padded={false}>
            {DAYS.map((d, i) => {
              const h = business_hours[d];
              return (
                <View key={d} style={[styles.hourRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                  <Txt variant="bodyStrong" style={{ width: 90, textTransform: "capitalize" }}>{d}</Txt>
                  <Txt variant="label" style={{ flex: 1, color: h.enabled ? theme.colors.textDim : theme.colors.textFaint }}>
                    {h.enabled ? `${h.open} — ${h.close}` : "Closed"}
                  </Txt>
                  <Switch
                    testID={`hours-${d}`}
                    value={h.enabled}
                    onValueChange={(v) => patch("business_hours", { ...business_hours, [d]: { ...h, enabled: v } })}
                    trackColor={{ true: theme.colors.accent, false: theme.colors.border }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              );
            })}
          </GlassCard>

          {/* Calling rules */}
          <SectionTitle icon="options-outline" title="Calling Rules" />
          <GlassCard>
            <ToggleRow label="Detect busy signal" value={calling_rules.detect_busy} onChange={(v) => patch("calling_rules", { ...calling_rules, detect_busy: v })} testID="rules-busy" />
            <Divider />
            <ToggleRow label="Detect wrong number" value={calling_rules.detect_wrong_number} onChange={(v) => patch("calling_rules", { ...calling_rules, detect_wrong_number: v })} testID="rules-wrong" />
            <Divider />
            <ToggleRow label="Auto-transfer qualified" value={calling_rules.auto_transfer_on_qualified} onChange={(v) => patch("calling_rules", { ...calling_rules, auto_transfer_on_qualified: v })} testID="rules-transfer" />
            <Divider />
            <ToggleRow label="Block weekends" value={calling_rules.block_weekends} onChange={(v) => patch("calling_rules", { ...calling_rules, block_weekends: v })} testID="rules-weekends" />
            <Divider />
            <NumericRow
              label="Max retries" value={calling_rules.max_retries}
              onChange={(v) => patch("calling_rules", { ...calling_rules, max_retries: v })} testID="rules-retries"
              min={0} max={10}
            />
            <Divider />
            <NumericRow
              label="Retry interval (min)" value={calling_rules.retry_interval_min}
              onChange={(v) => patch("calling_rules", { ...calling_rules, retry_interval_min: v })} testID="rules-interval"
              min={5} max={240} step={5}
            />
            <Divider />
            <NumericRow
              label="Max concurrent calls" value={calling_rules.max_concurrent_calls}
              onChange={(v) => patch("calling_rules", { ...calling_rules, max_concurrent_calls: v })} testID="rules-concurrent"
              min={1} max={64}
            />
          </GlassCard>

          {/* Languages */}
          <SectionTitle icon="language-outline" title="Languages" />
          <GlassCard>
            <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 8 }}>PRIMARY · {languages.primary?.toUpperCase()}</Txt>
            <View style={styles.chipWrap}>
              {["English", "Arabic", "Hindi", "Mandarin", "French", "Spanish", "German", "Japanese", "Portuguese"].map((l) => {
                const on = languages.enabled?.includes(l);
                return (
                  <TouchableOpacity
                    key={l}
                    testID={`lang-${l}`}
                    onPress={() => {
                      const next = on
                        ? { ...languages, enabled: languages.enabled.filter((x: string) => x !== l) }
                        : { ...languages, enabled: [...(languages.enabled || []), l] };
                      patch("languages", next);
                    }}
                    style={[styles.miniChip, on && styles.miniChipActive]}
                  >
                    <Txt variant="caption" style={{ color: on ? theme.colors.text : theme.colors.textDim }}>{l}</Txt>
                  </TouchableOpacity>
                );
              })}
            </View>
          </GlassCard>

          {/* Voice defaults */}
          <SectionTitle icon="mic-outline" title="Voice Settings" />
          <GlassCard>
            <RowKV k="Voice engine" v={voice_defaults.engine} />
            <Divider />
            <RowKV k="Active profile" v={voice_defaults.profile_id} />
            <Divider />
            <RowKV k="Emotion" v={voice_defaults.emotion} />
            <Divider />
            <RowKV k="Speed / Pitch / Warmth" v={`${voice_defaults.speed} · ${voice_defaults.pitch} · ${voice_defaults.warmth}`} />
            <TouchableOpacity testID="voice-open" onPress={() => router.push("/voice")} style={styles.linkBtn}>
              <Txt variant="caption" style={{ color: theme.colors.accent }}>OPEN VOICE STUDIO →</Txt>
            </TouchableOpacity>
          </GlassCard>

          {/* Security */}
          <SectionTitle icon="shield-checkmark-outline" title="Security" />
          <GlassCard>
            <ToggleRow label="Two-factor authentication" value={security.two_factor} onChange={(v) => patch("security", { ...security, two_factor: v })} testID="sec-2fa" />
            <Divider />
            <ToggleRow label="SSO (SAML)" value={security.sso} onChange={(v) => patch("security", { ...security, sso: v })} testID="sec-sso" />
            <Divider />
            <ToggleRow label="IP allowlist" value={security.ip_allowlist_enabled} onChange={(v) => patch("security", { ...security, ip_allowlist_enabled: v })} testID="sec-ip" />
            <Divider />
            <NumericRow
              label="Session timeout (min)" value={security.session_timeout_min}
              onChange={(v) => patch("security", { ...security, session_timeout_min: v })} testID="sec-timeout"
              min={5} max={240} step={5}
            />
            <Divider />
            <RowKV k="Audit log retention" v={`${security.audit_log_retention_days} days`} />
          </GlassCard>

          {/* API keys */}
          <SectionTitle icon="key-outline" title="API Keys" />
          <GlassCard padded={false}>
            {api_keys.map((k: any, i: number) => (
              <View key={k.id} style={[styles.keyRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyStrong">{k.name}</Txt>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 2, fontFamily: theme.font.mono }}>{k.prefix}</Txt>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted }}>USED {k.last_used}</Txt>
                  <TouchableOpacity style={styles.revokePill}>
                    <Txt variant="caption" style={{ color: theme.colors.danger }}>REVOKE</Txt>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            <TouchableOpacity testID="new-key" style={styles.linkBtn}>
              <Ionicons name="add" size={14} color={theme.colors.accent} />
              <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 6 }}>GENERATE NEW KEY</Txt>
            </TouchableOpacity>
          </GlassCard>

          {/* Integrations */}
          <SectionTitle icon="link-outline" title="Integrations" />
          <View style={styles.intGrid}>
            {integrations.map((it: any) => (
              <TouchableOpacity
                key={it.key}
                testID={`integration-${it.key}`}
                activeOpacity={0.9}
                onPress={() => {
                  const next = integrations.map((x: any) => x.key === it.key ? { ...x, connected: !x.connected } : x);
                  patch("integrations", next);
                }}
              >
                <GlassCard style={[styles.intCard, it.connected && styles.intCardConnected]} padded={false}>
                  <View style={styles.intInner}>
                    <View style={[styles.intIcon, it.connected && { backgroundColor: "rgba(52,211,153,0.14)", borderColor: "rgba(52,211,153,0.35)" }]}>
                      <Ionicons name={it.icon} size={16} color={it.connected ? theme.colors.success : theme.colors.textDim} />
                    </View>
                    <Txt variant="bodyStrong" style={{ marginTop: 12 }} numberOfLines={1}>{it.name}</Txt>
                    <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 2 }} numberOfLines={1}>{it.category}</Txt>
                    <View style={styles.intStatus}>
                      <View style={[styles.intDot, { backgroundColor: it.connected ? theme.colors.success : theme.colors.textFaint }]} />
                      <Txt variant="caption" style={{ color: it.connected ? theme.colors.success : theme.colors.textFaint, marginLeft: 6 }}>
                        {it.connected ? "CONNECTED" : "OFFLINE"}
                      </Txt>
                    </View>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            ))}
          </View>

          {/* Backup */}
          <SectionTitle icon="cloud-outline" title="Backup System" />
          <GlassCard>
            <ToggleRow label="Automatic backup" value={backup.auto_backup_enabled} onChange={(v) => patch("backup", { ...backup, auto_backup_enabled: v })} testID="backup-auto" />
            <Divider />
            <RowKV k="Frequency" v={backup.frequency} />
            <Divider />
            <RowKV k="Retention" v={`${backup.retention_days} days`} />
            <Divider />
            <RowKV k="Last backup" v={backup.last_backup} />
            <Divider />
            <RowKV k="Storage" v={backup.location} />
            <TouchableOpacity testID="backup-now" style={styles.linkBtn}>
              <Ionicons name="cloud-upload-outline" size={14} color={theme.colors.accent} />
              <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 6 }}>BACKUP NOW</Txt>
            </TouchableOpacity>
          </GlassCard>

          {/* RBAC */}
          <SectionTitle icon="people-outline" title="Roles & Access" />
          <GlassCard padded={false}>
            {rbac.roles.map((r: any, i: number) => (
              <View key={r.id} style={[styles.roleRow, i > 0 && { borderTopWidth: 1, borderTopColor: theme.colors.border }]}>
                <View style={styles.roleBadge}>
                  <Ionicons name="shield-outline" size={14} color={theme.colors.accent} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt variant="bodyStrong">{r.name}</Txt>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 2 }} numberOfLines={2}>
                    {r.permissions.join(" · ")}
                  </Txt>
                </View>
                <View style={styles.seatPill}>
                  <Txt variant="caption" style={{ color: theme.colors.text }}>{r.seats}</Txt>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted }}> seats</Txt>
                </View>
              </View>
            ))}
          </GlassCard>

          {/* Reset workspace */}
          <SectionTitle icon="refresh-outline" title="Data & Reset" />
          <GlassCard>
            <TouchableOpacity
              testID="reset-workspace"
              onPress={async () => {
                try { await api.resetWorkspace(); } catch {}
                setData(await api.settings().catch(() => data));
              }}
              style={styles.dangerBtn}
              activeOpacity={0.85}
            >
              <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt variant="bodyStrong" style={{ color: theme.colors.danger }}>Reset workspace data</Txt>
                <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>
                  Deletes all leads, properties, calls, meetings, follow-ups & AI chat history. Templates & settings are preserved.
                </Txt>
              </View>
            </TouchableOpacity>
            <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 4 }} />
            <TouchableOpacity
              testID="rerun-onboarding"
              onPress={() => router.push("/onboarding-wizard")}
              style={styles.dangerBtn}
              activeOpacity={0.85}
            >
              <Ionicons name="sparkles-outline" size={16} color={theme.colors.accent} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt variant="bodyStrong" style={{ color: theme.colors.accent }}>Re-run onboarding wizard</Txt>
                <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>
                  Change market · language · agency profile · Maya&apos;s personality style.
                </Txt>
              </View>
            </TouchableOpacity>
          </GlassCard>

          {/* Sign out */}
          <TouchableOpacity testID="settings-signout-button" onPress={handleSignOut} style={{ marginTop: 24 }}>
            <GlassCard style={styles.signOut}>
              <Ionicons name="log-out-outline" size={16} color={theme.colors.danger} />
              <Txt variant="bodyStrong" style={{ color: theme.colors.danger, marginLeft: 10 }}>Sign out</Txt>
            </GlassCard>
          </TouchableOpacity>

          <Txt variant="caption" style={styles.footer}>
            FUTURE CARE AI VOICE OS · v1.0 · {(user?.email || "").toUpperCase()}
          </Txt>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function SectionTitle({ icon, title }: { icon: any; title: string }) {
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={14} color={theme.colors.accent} />
      </View>
      <Txt variant="caption" style={{ color: theme.colors.text, marginLeft: 8 }}>{title.toUpperCase()}</Txt>
    </View>
  );
}

function Field({ label, value, onChange, testID }: any) {
  return (
    <View style={styles.field}>
      <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 6 }}>{label}</Txt>
      <TextInput
        testID={testID}
        value={value ?? ""}
        onChangeText={onChange}
        placeholderTextColor={theme.colors.textFaint}
        style={styles.input}
      />
    </View>
  );
}

function ToggleRow({ label, value, onChange, testID }: any) {
  return (
    <View style={styles.toggleRow}>
      <Txt variant="bodyStrong" style={{ flex: 1 }}>{label}</Txt>
      <Switch
        testID={testID}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: theme.colors.accent, false: theme.colors.border }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

function NumericRow({ label, value, onChange, testID, min, max, step = 1 }: any) {
  return (
    <View style={styles.toggleRow}>
      <Txt variant="bodyStrong" style={{ flex: 1 }}>{label}</Txt>
      <View style={styles.stepper}>
        <TouchableOpacity onPress={() => onChange(Math.max(min ?? 0, (value || 0) - step))} style={styles.stepperBtn}>
          <Ionicons name="remove" size={14} color={theme.colors.text} />
        </TouchableOpacity>
        <Txt testID={testID} variant="bodyStrong" style={{ minWidth: 42, textAlign: "center" }}>{value}</Txt>
        <TouchableOpacity onPress={() => onChange(Math.min(max ?? 999, (value || 0) + step))} style={styles.stepperBtn}>
          <Ionicons name="add" size={14} color={theme.colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function RowKV({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.kvRow}>
      <Txt variant="body" style={{ flex: 1, color: theme.colors.textDim }}>{k}</Txt>
      <Txt variant="bodyStrong" numberOfLines={1} style={{ maxWidth: "60%", textAlign: "right" }}>{v}</Txt>
    </View>
  );
}

function Divider() { return <View style={{ height: 1, backgroundColor: theme.colors.border }} />; }

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 8 },
  sectionTitle: { flexDirection: "row", alignItems: "center", marginTop: 28, marginBottom: 12 },
  sectionIcon: {
    width: 24, height: 24, borderRadius: 8,
    backgroundColor: "rgba(106,123,255,0.14)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  field: { marginBottom: 12 },
  row: { flexDirection: "row", gap: 10 },
  input: {
    color: theme.colors.text, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 12, backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  hourRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  toggleRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
  stepper: {
    flexDirection: "row", alignItems: "center", gap: 6,
    padding: 4, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  stepperBtn: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  kvRow: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
  linkBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    marginTop: 14, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.3)", backgroundColor: "rgba(106,123,255,0.06)",
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  miniChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  miniChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  keyRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  revokePill: {
    marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(244,63,94,0.35)", backgroundColor: "rgba(244,63,94,0.10)",
  },
  intGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  intCard: { width: "48%", height: 140, overflow: "hidden" },
  intCardConnected: { borderColor: "rgba(52,211,153,0.35)" },
  intInner: { padding: 14, flex: 1, justifyContent: "space-between" },
  intIcon: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
    alignItems: "center", justifyContent: "center",
  },
  intStatus: { flexDirection: "row", alignItems: "center", marginTop: 10 },
  intDot: { width: 6, height: 6, borderRadius: 3 },
  roleRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14 },
  roleBadge: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: "rgba(106,123,255,0.14)", borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  seatPill: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  signOut: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    paddingVertical: 14,
  },
  dangerBtn: {
    flexDirection: "row", alignItems: "flex-start", paddingVertical: 14,
  },
  footer: { textAlign: "center", marginTop: 24, color: theme.colors.textFaint, letterSpacing: 1.4 },
});
