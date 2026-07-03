import React, { useEffect, useMemo, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, TextInput, Image, ActivityIndicator } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { useCurrency } from "@/src/context/CurrencyContext";

const MARKETS = [
  {
    key: "dubai",
    name: "Dubai / Middle East",
    tagline: "Luxury towers · Palm villas · Golden Visa buyers",
    bg: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80",
    currency: "AED" as const,
    accent: "#F4B942",
  },
  {
    key: "india",
    name: "India",
    tagline: "Metro city penthouses · NRI investors · Emerging markets",
    bg: "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80",
    currency: "INR" as const,
    accent: "#22D3EE",
  },
  {
    key: "international",
    name: "International",
    tagline: "US · EU · APAC · High-net-worth global buyers",
    bg: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
    currency: "USD" as const,
    accent: "#6A7BFF",
  },
];

const STYLES: { key: any; label: string; sub: string }[] = [
  { key: "luxury_calm", label: "Luxury · Calm", sub: "Unhurried, warm, quiet confidence" },
  { key: "warm_advisory", label: "Warm · Advisory", sub: "Consultative, empathetic, patient" },
  { key: "confident_direct", label: "Confident · Direct", sub: "Executive, closer-forward, decisive" },
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setCurrency } = useCurrency();
  const [step, setStep] = useState(0);
  const [market, setMarket] = useState<any>(MARKETS[0]);
  const [style, setStyle] = useState(STYLES[0].key);
  const [company, setCompany] = useState("");
  const [tagline, setTagline] = useState("The AI Workforce for Real Estate");
  const [languages, setLanguages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [presets, setPresets] = useState<any[]>([]);

  useEffect(() => {
    api.marketPresets().then((r: any) => {
      setPresets(r.markets || []);
      const first = (r.markets || []).find((m: any) => m.key === market.key);
      if (first?.languages && languages.length === 0) setLanguages(first.languages.slice(0, 4));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const p = presets.find((m: any) => m.key === market.key);
    if (p) setLanguages(p.languages.slice(0, 4));
  }, [market.key, presets]);

  const preset = useMemo(() => presets.find((m: any) => m.key === market.key), [presets, market.key]);

  const next = async () => {
    if (step < 2) return setStep(step + 1);
    if (!company.trim()) return;
    setSaving(true);
    try {
      await api.completeOnboarding({
        company_name: company.trim(),
        market: market.key,
        tagline,
        languages,
        currency: market.currency,
        personality_style: style,
      });
      await setCurrency(market.currency);
      router.replace("/(tabs)");
    } catch (e) { console.log(e); }
    setSaving(false);
  };

  const toggleLang = (l: string) => {
    setLanguages((prev) => prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]);
  };

  const skip = () => router.replace("/(tabs)");

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top", "bottom"]} style={{ flex: 1 }}>
        {/* Progress */}
        <View style={styles.stepDots}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={[styles.dot, step >= i && styles.dotActive]} />
          ))}
          <TouchableOpacity testID="onboarding-skip" onPress={skip} style={styles.skip}>
            <Txt variant="caption" style={{ color: theme.colors.textMuted }}>SKIP</Txt>
          </TouchableOpacity>
        </View>

        <KeyboardAwareScrollView bottomOffset={100} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]}>
          {step === 0 && (
            <>
              <Txt variant="caption" style={{ color: theme.colors.accent }}>STEP 01 · MARKET</Txt>
              <Txt variant="h1" style={{ marginTop: 8, marginBottom: 8 }}>Choose your{"\n"}primary market</Txt>
              <Txt variant="body" style={{ marginBottom: 20 }}>
                Maya adapts her language, tone and pricing to your market instantly.
              </Txt>
              {MARKETS.map((m) => {
                const active = market.key === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    testID={`market-${m.key}`}
                    onPress={() => setMarket(m)}
                    activeOpacity={0.9}
                  >
                    <GlassCard style={[styles.marketCard, active && { borderColor: m.accent, backgroundColor: `${m.accent}0F` }]} padded={false}>
                      <Image source={{ uri: m.bg }} style={styles.marketImg} />
                      <View style={styles.marketImgTint} />
                      <View style={styles.marketBody}>
                        <View style={{ flex: 1 }}>
                          <Txt variant="h3">{m.name}</Txt>
                          <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 4 }} numberOfLines={2}>{m.tagline}</Txt>
                        </View>
                        <View style={[styles.currencyBadge, { borderColor: `${m.accent}55`, backgroundColor: `${m.accent}18` }]}>
                          <Txt variant="caption" style={{ color: m.accent }}>{m.currency}</Txt>
                        </View>
                      </View>
                      {active && (
                        <View style={[styles.checkBadge, { backgroundColor: m.accent }]}>
                          <Ionicons name="checkmark" size={12} color="#05060B" />
                        </View>
                      )}
                    </GlassCard>
                  </TouchableOpacity>
                );
              })}
            </>
          )}

          {step === 1 && (
            <>
              <Txt variant="caption" style={{ color: theme.colors.accent }}>STEP 02 · AGENCY PROFILE</Txt>
              <Txt variant="h1" style={{ marginTop: 8, marginBottom: 8 }}>Your agency, your{"\n"}workforce</Txt>
              <Txt variant="body" style={{ marginBottom: 20 }}>These details appear on every proposal, quote, and email your AI sends.</Txt>

              <GlassCard>
                <Field label="AGENCY NAME" value={company} onChange={setCompany} testID="agency-name" placeholder="e.g. Marina Bay Realty" />
                <Field label="TAGLINE" value={tagline} onChange={setTagline} testID="agency-tagline" />
                <View style={{ marginTop: 4 }}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 8 }}>LANGUAGES · MAYA WILL SPEAK</Txt>
                  <View style={styles.chipWrap}>
                    {(preset?.languages || ["English"]).map((l: string) => {
                      const on = languages.includes(l);
                      return (
                        <TouchableOpacity key={l} testID={`lang-${l}`} onPress={() => toggleLang(l)} style={[styles.miniChip, on && styles.miniChipActive]}>
                          <Txt variant="caption" style={{ color: on ? theme.colors.text : theme.colors.textDim }}>{l}</Txt>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </GlassCard>
            </>
          )}

          {step === 2 && (
            <>
              <Txt variant="caption" style={{ color: theme.colors.accent }}>STEP 03 · PERSONALITY</Txt>
              <Txt variant="h1" style={{ marginTop: 8, marginBottom: 8 }}>Tune Maya&apos;s{"\n"}personality</Txt>
              <Txt variant="body" style={{ marginBottom: 20 }}>Pick the style that best matches your brand. You can fine-tune later.</Txt>

              {STYLES.map((s) => {
                const active = style === s.key;
                return (
                  <TouchableOpacity
                    key={s.key}
                    testID={`style-${s.key}`}
                    onPress={() => setStyle(s.key)}
                    activeOpacity={0.9}
                  >
                    <GlassCard style={[styles.styleCard, active && { borderColor: theme.colors.accent }]}>
                      <View style={styles.styleHead}>
                        <View style={[styles.styleDot, active && { backgroundColor: theme.colors.accent, borderColor: theme.colors.accent }]}>
                          {active && <Ionicons name="checkmark" size={10} color="#05060B" />}
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Txt variant="bodyStrong">{s.label}</Txt>
                          <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{s.sub}</Txt>
                        </View>
                      </View>
                    </GlassCard>
                  </TouchableOpacity>
                );
              })}

              {!!preset?.greeting && (
                <GlassCard style={{ marginTop: 16 }}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 8 }}>MAYA&apos;S FIRST WORDS</Txt>
                  <Txt variant="body" style={{ color: theme.colors.text, fontStyle: "italic", lineHeight: 22 }}>
                    &ldquo;{String(preset.greeting).replace("{{company}}", company || "your agency")}&rdquo;
                  </Txt>
                </GlassCard>
              )}
            </>
          )}
        </KeyboardAwareScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          {step > 0 && (
            <TouchableOpacity testID="onboarding-back" onPress={() => setStep(step - 1)} style={styles.backBtn}>
              <Ionicons name="chevron-back" size={18} color={theme.colors.text} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            testID="onboarding-next"
            onPress={next}
            style={[styles.nextBtn, saving && { opacity: 0.7 }]}
            disabled={saving || (step === 1 && !company.trim())}
            activeOpacity={0.9}
          >
            {saving ? (
              <ActivityIndicator color="#05060B" />
            ) : (
              <>
                <Txt variant="bodyStrong" style={{ color: "#05060B" }}>{step === 2 ? "Launch workspace" : "Continue"}</Txt>
                <Ionicons name="arrow-forward" size={16} color="#05060B" style={{ marginLeft: 8 }} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

function Field({ label, value, onChange, testID, placeholder }: any) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 6 }}>{label}</Txt>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textFaint}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  stepDots: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 8, gap: 8 },
  dot: { width: 24, height: 4, borderRadius: 2, backgroundColor: theme.colors.border },
  dotActive: { backgroundColor: theme.colors.accent },
  skip: { marginLeft: "auto", padding: 8 },
  scroll: { paddingHorizontal: 20, paddingTop: 16 },
  marketCard: { overflow: "hidden", marginBottom: 12, height: 140 },
  marketImg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  marketImgTint: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(5,6,11,0.72)" },
  marketBody: { flex: 1, flexDirection: "row", alignItems: "center", padding: 18 },
  currencyBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  checkBadge: {
    position: "absolute", top: 14, right: 14, width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
  },
  input: {
    color: theme.colors.text, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 12, backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  miniChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  miniChipActive: { borderColor: theme.colors.accent, backgroundColor: theme.colors.accentSoft },
  styleCard: { marginBottom: 10 },
  styleHead: { flexDirection: "row", alignItems: "center" },
  styleDot: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 1.5, borderColor: theme.colors.border, alignItems: "center", justifyContent: "center",
  },
  footer: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 20, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle, backgroundColor: "rgba(5,6,11,0.85)",
  },
  backBtn: {
    width: 52, height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  nextBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", paddingVertical: 16, borderRadius: 14,
  },
});
