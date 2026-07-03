import React, { useCallback, useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Modal, TextInput, RefreshControl } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme, stageMeta, money } from "@/src/theme";
import { api } from "@/src/api";
import { useCurrency } from "@/src/context/CurrencyContext";

const STAGES = ["new", "qualified", "contacted", "site_visit", "closed"] as const;
const SOURCES = ["manual", "csv_upload", "excel", "crm_import", "webform", "referral"];

export default function CRM() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currency } = useCurrency();
  const [leads, setLeads] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [activeStage, setActiveStage] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [l, e] = await Promise.all([api.leads(), api.employees()]);
    setLeads(l);
    setEmployees(e);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, [load]);

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelected(next);
  };

  const bulk = async (action: string, value?: string) => {
    if (selected.size === 0) return;
    await api.bulkAction(Array.from(selected), action, value);
    setSelected(new Set());
    await load();
  };

  const cycleStage = async (lead: any) => {
    const idx = STAGES.indexOf(lead.stage);
    const next = STAGES[(idx + 1) % STAGES.length];
    await api.updateLead(lead.id, { stage: next });
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, stage: next } : l)));
  };

  const filtered = leads.filter((l) => {
    if (activeStage !== "all" && l.stage !== activeStage) return false;
    if (search && !`${l.name} ${l.phone} ${l.email} ${l.country} ${l.property_interest}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <View style={styles.stickyHeader}>
          <View style={styles.headerRow}>
            <View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>LEAD MANAGEMENT</Txt>
              <Txt variant="h2" style={{ marginTop: 4 }}>CRM</Txt>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity testID="crm-import-button" onPress={() => setShowImport(true)} style={styles.iconBtn}>
                <Ionicons name="cloud-upload-outline" size={18} color={theme.colors.text} />
              </TouchableOpacity>
              <TouchableOpacity testID="crm-add-button" onPress={() => setShowAdd(true)} style={styles.iconBtn}>
                <Ionicons name="add" size={20} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={14} color={theme.colors.textMuted} />
            <TextInput
              testID="crm-search-input"
              value={search}
              onChangeText={setSearch}
              placeholder="Search name, phone, country, property…"
              placeholderTextColor={theme.colors.textFaint}
              style={styles.searchInput}
            />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            <Chip active={activeStage === "all"} onPress={() => setActiveStage("all")} label={`All · ${leads.length}`} />
            {STAGES.map((s) => {
              const meta = stageMeta[s];
              const count = leads.filter((l) => l.stage === s).length;
              return (
                <Chip
                  key={s}
                  active={activeStage === s}
                  onPress={() => setActiveStage(s)}
                  label={`${meta.label} · ${count}`}
                  color={meta.color}
                  testID={`crm-chip-${s}`}
                />
              );
            })}
          </ScrollView>
        </View>

        {selected.size > 0 && (
          <View style={styles.bulkBar}>
            <Txt variant="bodyStrong">{selected.size} selected</Txt>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity testID="bulk-qualify" onPress={() => bulk("set_stage", "qualified")} style={styles.bulkBtn}>
                <Txt variant="caption" style={{ color: theme.colors.accent }}>QUALIFY</Txt>
              </TouchableOpacity>
              <TouchableOpacity testID="bulk-tag" onPress={() => bulk("add_tag", "VIP")} style={styles.bulkBtn}>
                <Txt variant="caption" style={{ color: theme.colors.amber }}>TAG · VIP</Txt>
              </TouchableOpacity>
              <TouchableOpacity testID="bulk-delete" onPress={() => bulk("delete")} style={styles.bulkBtn}>
                <Txt variant="caption" style={{ color: theme.colors.danger }}>DELETE</Txt>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={theme.colors.accent} />}
          showsVerticalScrollIndicator={false}
        >
          {filtered.length === 0 ? (
            <GlassCard><Txt variant="body">No leads match your filters.</Txt></GlassCard>
          ) : filtered.map((lead) => {
            const emp = employees.find((e) => e.id === lead.assigned_ai);
            const meta = stageMeta[lead.stage] || stageMeta.new;
            const isSel = selected.has(lead.id);
            return (
              <TouchableOpacity
                key={lead.id}
                testID={`lead-card-${lead.id}`}
                activeOpacity={0.9}
                onPress={() => router.push(`/lead/${lead.id}`)}
                onLongPress={() => toggleSelect(lead.id)}
              >
                <GlassCard style={[styles.leadCard, isSel && styles.leadCardSel]}>
                  <View style={styles.leadTop}>
                    <TouchableOpacity onPress={() => toggleSelect(lead.id)} style={styles.checkbox} testID={`select-${lead.id}`}>
                      {isSel && <Ionicons name="checkmark" size={14} color={theme.colors.accent} />}
                    </TouchableOpacity>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Txt variant="h3" numberOfLines={1}>{lead.name}</Txt>
                      <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>
                        {lead.property_interest || lead.property_type || "—"} · {money(lead.budget || 0, currency)}
                      </Txt>
                    </View>
                    <View style={styles.scorePill}>
                      <Txt variant="caption" style={{ color: theme.colors.accent }}>SCORE</Txt>
                      <Txt variant="bodyStrong" style={{ color: theme.colors.accent }}>{lead.score ?? "—"}</Txt>
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <Meta icon="call-outline" text={lead.phone} />
                    {!!lead.country && <Meta icon="earth-outline" text={lead.country} />}
                    {!!lead.language && <Meta icon="language-outline" text={lead.language} />}
                  </View>

                  {!!lead.tags?.length && (
                    <View style={styles.tagRow}>
                      {lead.tags.map((t: string) => (
                        <View key={t} style={styles.tag}>
                          <Txt variant="caption" style={{ color: theme.colors.accent }}>{t}</Txt>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={styles.leadFoot}>
                    <TouchableOpacity onPress={() => cycleStage(lead)} style={[styles.stagePill, { backgroundColor: meta.bg, borderColor: meta.color + "55" }]} testID={`advance-${lead.id}`}>
                      <Txt variant="caption" style={{ color: meta.color }}>{meta.label}</Txt>
                      <Ionicons name="chevron-forward" size={12} color={meta.color} style={{ marginLeft: 4 }} />
                    </TouchableOpacity>
                    {emp && (
                      <View style={styles.aiRow}>
                        <Image source={{ uri: emp.avatar }} style={styles.aiAvatar} />
                        <Txt variant="caption" style={{ color: theme.colors.textDim, marginLeft: 6 }} numberOfLines={1}>{emp.name}</Txt>
                      </View>
                    )}
                    <Txt variant="caption" style={{ color: theme.colors.textMuted }}>{(lead.source || "manual").toUpperCase()}</Txt>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <AddLeadModal visible={showAdd} onClose={() => setShowAdd(false)} onSaved={load} employees={employees} />
        <ImportLeadsModal visible={showImport} onClose={() => setShowImport(false)} onSaved={load} />
      </SafeAreaView>
    </View>
  );
}

function Chip({ label, active, onPress, color, testID }: any) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      style={[
        styles.chip,
        active && (color ? { borderColor: color, backgroundColor: `${color}22` } : styles.chipActive),
      ]}
    >
      <Txt variant="caption" style={{ color: active ? (color || theme.colors.text) : theme.colors.textDim }}>{label}</Txt>
    </TouchableOpacity>
  );
}

function Meta({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={styles.metaItem}>
      <Ionicons name={icon} size={11} color={theme.colors.textMuted} />
      <Txt variant="caption" style={{ color: theme.colors.textMuted, marginLeft: 4 }} numberOfLines={1}>{text}</Txt>
    </View>
  );
}

function AddLeadModal({ visible, onClose, onSaved, employees }: any) {
  const [form, setForm] = useState<any>({ name: "", phone: "", email: "", country: "", language: "English", property_type: "villa", property_interest: "", area: "", budget: "", source: "manual", stage: "new", notes: "" });
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!form.name || !form.phone) return;
    setSaving(true);
    try {
      const body = { ...form, budget: form.budget ? Number(form.budget) : null, assigned_ai: employees[0]?.id };
      await api.createLead(body);
      onClose();
      setForm({ name: "", phone: "", email: "", country: "", language: "English", property_type: "villa", property_interest: "", area: "", budget: "", source: "manual", stage: "new", notes: "" });
      await onSaved();
    } catch {}
    setSaving(false);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalWrap}>
        <View style={styles.modalBackdrop} onTouchEnd={onClose} />
        <View style={styles.modalPanel}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHead}>
            <Txt variant="h2">Add Lead</Txt>
            <TouchableOpacity onPress={onClose} testID="add-close">
              <Ionicons name="close" size={22} color={theme.colors.textDim} />
            </TouchableOpacity>
          </View>
          <KeyboardAwareScrollView bottomOffset={80} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
            <Input label="NAME" value={form.name} onChange={(v) => setForm({ ...form, name: v })} testID="add-name" />
            <Input label="MOBILE" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} testID="add-phone" keyboardType="phone-pad" />
            <Input label="EMAIL" value={form.email} onChange={(v) => setForm({ ...form, email: v })} testID="add-email" keyboardType="email-address" />
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}><Input label="COUNTRY" value={form.country} onChange={(v) => setForm({ ...form, country: v })} testID="add-country" /></View>
              <View style={{ flex: 1 }}><Input label="LANGUAGE" value={form.language} onChange={(v) => setForm({ ...form, language: v })} testID="add-language" /></View>
            </View>
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}><Input label="PROPERTY TYPE" value={form.property_type} onChange={(v) => setForm({ ...form, property_type: v })} testID="add-ptype" /></View>
              <View style={{ flex: 1 }}><Input label="AREA" value={form.area} onChange={(v) => setForm({ ...form, area: v })} testID="add-area" /></View>
            </View>
            <View style={styles.formRow}>
              <View style={{ flex: 1 }}><Input label="BUDGET" value={form.budget} onChange={(v) => setForm({ ...form, budget: v })} testID="add-budget" keyboardType="numeric" /></View>
              <View style={{ flex: 1 }}><Input label="SOURCE" value={form.source} onChange={(v) => setForm({ ...form, source: v })} testID="add-source" /></View>
            </View>
            <Input label="NOTES" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} testID="add-notes" multiline />
            <TouchableOpacity testID="add-submit" onPress={submit} disabled={saving} style={[styles.primaryBtn, saving && { opacity: 0.7 }]}>
              <Txt variant="bodyStrong" style={{ color: "#05060B" }}>{saving ? "Saving…" : "Add lead"}</Txt>
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  );
}

function ImportLeadsModal({ visible, onClose, onSaved }: any) {
  const [csv, setCsv] = useState("Ivan Grigoryev,+7 495 555 9101,ivan@grigoryev.ru,Russia,Russian,15000000,villa,Aspen\nHelena Fischer,+49 30 555 4102,helena@fischer.de,Germany,German,8500000,penthouse,Manhattan");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const rows = csv.trim().split(/\r?\n/).map((line) => {
        const [name, phone, email, country, language, budget, property_type, area] = line.split(",").map((s) => s?.trim());
        return { name, phone, email, country, language, property_type, area, budget: budget ? Number(budget) : undefined, source: "csv_upload" };
      }).filter((r) => r.name && r.phone);
      const r = await api.bulkImport(rows, "csv_upload");
      setResult(r);
      await onSaved();
    } catch (e: any) {
      setResult({ error: e.message });
    }
    setLoading(false);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalWrap}>
        <View style={styles.modalBackdrop} onTouchEnd={onClose} />
        <View style={styles.modalPanel}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHead}>
            <Txt variant="h2">Import Leads</Txt>
            <TouchableOpacity onPress={onClose} testID="import-close"><Ionicons name="close" size={22} color={theme.colors.textDim} /></TouchableOpacity>
          </View>
          <KeyboardAwareScrollView bottomOffset={80} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
            <Txt variant="label" style={{ color: theme.colors.textDim, marginBottom: 12 }}>
              Paste CSV rows (Name,Phone,Email,Country,Language,Budget,PropertyType,Area) — one lead per line. Duplicates auto-detected by phone.
            </Txt>
            <View style={styles.formatChips}>
              {["CSV", "EXCEL (.xlsx paste)", "HubSpot", "Salesforce"].map((s) => (
                <View key={s} style={styles.formatChip}>
                  <Txt variant="caption" style={{ color: theme.colors.textDim }}>{s}</Txt>
                </View>
              ))}
            </View>
            <TextInput
              testID="import-csv-input"
              value={csv}
              onChangeText={setCsv}
              multiline
              placeholder="Name,Phone,Email,Country,Language,Budget,PropertyType,Area"
              placeholderTextColor={theme.colors.textFaint}
              style={styles.csvInput}
            />
            <TouchableOpacity testID="import-submit" onPress={submit} disabled={loading} style={[styles.primaryBtn, loading && { opacity: 0.7 }]}>
              <Txt variant="bodyStrong" style={{ color: "#05060B" }}>{loading ? "Importing…" : "Import"}</Txt>
            </TouchableOpacity>
            {result && (
              <View style={styles.resultBox} testID="import-result">
                {result.error ? (
                  <Txt variant="body" style={{ color: theme.colors.danger }}>{result.error}</Txt>
                ) : (
                  <>
                    <Txt variant="bodyStrong">Import complete</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 4 }}>Inserted: {result.inserted}</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textDim }}>Duplicates skipped: {result.duplicates}</Txt>
                  </>
                )}
              </View>
            )}
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Input({ label, value, onChange, testID, keyboardType, multiline }: any) {
  return (
    <View style={styles.field}>
      <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 6 }}>{label}</Txt>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChange}
        keyboardType={keyboardType}
        multiline={multiline}
        placeholderTextColor={theme.colors.textFaint}
        style={[styles.inputBase, multiline && { height: 72, textAlignVertical: "top" }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  stickyHeader: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: theme.colors.borderSubtle },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 },
  iconBtn: {
    width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 12, backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
    marginBottom: 12,
  },
  searchInput: { color: theme.colors.text, flex: 1, fontSize: 14, paddingVertical: 0 },
  chipRow: { gap: 8, paddingRight: 20 },
  chip: {
    height: 36, flexShrink: 0, paddingHorizontal: 14, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
    alignItems: "center", justifyContent: "center",
  },
  chipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  bulkBar: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingVertical: 12,
    backgroundColor: "rgba(106,123,255,0.10)", borderTopWidth: 1, borderBottomWidth: 1, borderColor: "rgba(106,123,255,0.28)",
  },
  bulkBtn: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  leadCard: { marginBottom: 10, paddingVertical: 16 },
  leadCardSel: { borderColor: theme.colors.accent, backgroundColor: "rgba(106,123,255,0.08)" },
  leadTop: { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: theme.colors.border,
    alignItems: "center", justifyContent: "center", marginTop: 2,
  },
  scorePill: {
    alignItems: "center", paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
    minWidth: 62,
  },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 8 },
  metaItem: { flexDirection: "row", alignItems: "center" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4, marginBottom: 8 },
  tag: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.35)", backgroundColor: "rgba(106,123,255,0.14)",
  },
  leadFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 },
  stagePill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  aiRow: { flexDirection: "row", alignItems: "center", flex: 1, marginHorizontal: 10 },
  aiAvatar: { width: 20, height: 20, borderRadius: 6 },
  // Modal
  modalWrap: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(5,6,11,0.7)" },
  modalPanel: {
    backgroundColor: "#0A0B14", borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40, maxHeight: "88%",
    borderTopWidth: 1, borderColor: theme.colors.border,
  },
  modalHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: theme.colors.border, alignSelf: "center", marginBottom: 14 },
  modalHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  field: { marginBottom: 12 },
  formRow: { flexDirection: "row", gap: 10 },
  inputBase: {
    color: theme.colors.text, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 12, backgroundColor: theme.colors.surfaceGlass,
    borderWidth: 1, borderColor: theme.colors.border,
  },
  primaryBtn: {
    backgroundColor: "#FFFFFF", paddingVertical: 14, borderRadius: 12, alignItems: "center", marginTop: 12,
  },
  csvInput: {
    color: theme.colors.text, fontSize: 13, padding: 14, borderRadius: 12,
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
    minHeight: 140, textAlignVertical: "top", fontFamily: theme.font.mono,
  },
  formatChips: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
  formatChip: {
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  resultBox: {
    marginTop: 16, padding: 16, borderRadius: 14,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
});
