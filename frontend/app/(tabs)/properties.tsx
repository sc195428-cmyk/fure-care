import React, { useCallback, useEffect, useState } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme, money } from "@/src/theme";
import { api } from "@/src/api";
import { useCurrency } from "@/src/context/CurrencyContext";

const statusMap: Record<string, { label: string; color: string }> = {
  available: { label: "AVAILABLE", color: "#34D399" },
  under_offer: { label: "UNDER OFFER", color: "#FBBF24" },
  sold: { label: "SOLD", color: "#6B6E7E" },
};

export default function Properties() {
  const insets = useSafeAreaInsets();
  const { currency } = useCurrency();
  const [items, setItems] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [matches, setMatches] = useState<any[]>([]);

  const load = useCallback(async () => {
    const list = await api.properties();
    setItems(list);
    if (!selected && list.length) {
      setSelected(list[0]);
    }
  }, [selected]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (selected) {
      api.propertyMatches(selected.id).then((r: any) => setMatches(r.matches || [])).catch(() => setMatches([]));
    }
  }, [selected?.id]);

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>PORTFOLIO</Txt>
              <Txt variant="h2" style={{ marginTop: 4 }}>Luxury Listings</Txt>
            </View>
            <View style={styles.iconBtn}><Ionicons name="add" size={20} color={theme.colors.text} /></View>
          </View>

          <GlassCard style={styles.summary}>
            <View style={styles.summaryRow}>
              <View style={{ flex: 1 }}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>TOTAL VALUE</Txt>
                <Txt variant="numeric" style={{ marginTop: 6 }}>{money(items.reduce((s, p) => s + (p.price || 0), 0), currency)}</Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="caption" style={{ color: theme.colors.textMuted }}>LISTINGS</Txt>
                <Txt variant="numeric" style={{ marginTop: 6 }}>{items.length}</Txt>
              </View>
            </View>
          </GlassCard>

          {items.map((p) => {
            const st = statusMap[p.status] || statusMap.available;
            const isSel = selected?.id === p.id;
            return (
              <TouchableOpacity key={p.id} activeOpacity={0.92} onPress={() => setSelected(p)} testID={`property-${p.id}`}>
                <GlassCard style={[styles.propCard, isSel && styles.propCardSel]} padded={false}>
                  <Image source={{ uri: p.image_url }} style={styles.propImg} />
                  <LinearGradient
                    colors={["transparent", "rgba(5,6,11,0.05)", "rgba(5,6,11,0.55)", "rgba(5,6,11,0.98)"]}
                    style={styles.propGrad}
                  />

                  <View style={styles.propOverlay}>
                    <View style={[styles.statusPill, { backgroundColor: `${st.color}22`, borderColor: `${st.color}55` }]}>
                      <View style={[styles.dot, { backgroundColor: st.color }]} />
                      <Txt variant="caption" style={{ color: st.color }}>{st.label}</Txt>
                    </View>
                    {!!p.roi_percent && (
                      <View style={styles.roiPill}>
                        <Ionicons name="trending-up" size={11} color={theme.colors.accent} />
                        <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 4 }}>ROI · {p.roi_percent}%</Txt>
                      </View>
                    )}
                  </View>

                  <View style={styles.propBody}>
                    <View style={styles.priceLine}>
                      <Txt variant="caption" style={{ color: theme.colors.accent, letterSpacing: 1.6 }}>ASKING</Txt>
                      <Txt variant="h1" style={styles.priceTag}>{money(p.price, currency)}</Txt>
                    </View>
                    <Txt variant="h2" style={{ fontSize: 22, letterSpacing: -0.4, marginTop: 8 }} numberOfLines={1}>{p.title}</Txt>
                    <View style={styles.locRow}>
                      <Ionicons name="location-outline" size={12} color={theme.colors.textDim} />
                      <Txt variant="label" style={{ color: theme.colors.textDim, marginLeft: 6, flex: 1 }} numberOfLines={1}>
                        {p.location}{!!p.developer && `  ·  ${p.developer}`}
                      </Txt>
                    </View>

                    <View style={styles.propStats}>
                      <Stat icon="bed-outline" label={`${p.bedrooms} beds`} />
                      <Stat icon="water-outline" label={`${p.bathrooms} baths`} />
                      <Stat icon="square-outline" label={`${p.area_sqft.toLocaleString()} sqft`} />
                    </View>

                    {!!p.photos?.length && (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 14 }}>
                        {p.photos.slice(0, 5).map((ph: string, i: number) => (
                          <Image key={i} source={{ uri: ph }} style={styles.thumb} />
                        ))}
                        {p.videos?.length ? (
                          <View style={[styles.thumb, styles.videoThumb]}>
                            <Ionicons name="play" size={16} color={theme.colors.text} />
                          </View>
                        ) : null}
                        {p.floor_plans?.length ? (
                          <View style={[styles.thumb, styles.videoThumb]}>
                            <Ionicons name="document-outline" size={16} color={theme.colors.text} />
                          </View>
                        ) : null}
                      </ScrollView>
                    )}

                    <TouchableOpacity style={styles.dispatchBtn} onPress={() => setSelected(p)}>
                      <Ionicons name="sparkles" size={12} color={theme.colors.accent} />
                      <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 6 }}>MATCH LEADS</Txt>
                    </TouchableOpacity>
                  </View>
                </GlassCard>
              </TouchableOpacity>
            );
          })}

          {selected && (
            <>
              <View style={styles.sectionHead}><Txt variant="caption">DETAILS · {selected.title.toUpperCase()}</Txt></View>

              {!!selected.amenities?.length && (
                <GlassCard style={{ marginBottom: 10 }}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 10 }}>AMENITIES</Txt>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {selected.amenities.map((a: string) => (
                      <View key={a} style={styles.amenity}>
                        <Txt variant="caption" style={{ color: theme.colors.textDim }}>{a}</Txt>
                      </View>
                    ))}
                  </View>
                </GlassCard>
              )}

              {(!!selected.payment_plan || !!selected.roi_percent) && (
                <GlassCard style={{ marginBottom: 10 }}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 10 }}>PAYMENT & ROI</Txt>
                  {!!selected.payment_plan && <Txt variant="body" style={{ marginBottom: 8 }}>{selected.payment_plan}</Txt>}
                  {!!selected.roi_percent && <Txt variant="label" style={{ color: theme.colors.accent }}>Expected ROI · {selected.roi_percent}% annually</Txt>}
                </GlassCard>
              )}

              {!!selected.nearby && (
                <GlassCard style={{ marginBottom: 10 }}>
                  <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 10 }}>NEARBY</Txt>
                  {!!selected.nearby.metro && <Nearby icon="subway-outline" text={`Metro · ${selected.nearby.metro}`} />}
                  {!!selected.nearby.schools?.length && <Nearby icon="school-outline" text={`Schools · ${selected.nearby.schools.join(", ")}`} />}
                  {!!selected.nearby.hospitals?.length && <Nearby icon="medical-outline" text={`Hospitals · ${selected.nearby.hospitals.join(", ")}`} />}
                </GlassCard>
              )}

              {/* Auto lead matches */}
              <View style={styles.sectionHead}>
                <Txt variant="caption">AI LEAD MATCHES</Txt>
                <Txt variant="label" style={{ color: theme.colors.accent }}>{matches.length} leads</Txt>
              </View>
              {matches.slice(0, 5).map((m) => (
                <GlassCard key={m.lead.id} style={styles.matchCard}>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyStrong" numberOfLines={1}>{m.lead.name}</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>
                      {money(m.lead.budget || 0, currency)} · {m.lead.country || "—"} · {(m.lead.stage || "new").toUpperCase()}
                    </Txt>
                  </View>
                  <View style={styles.matchScore}>
                    <Txt variant="caption" style={{ color: theme.colors.accent }}>MATCH</Txt>
                    <Txt variant="numeric" style={{ fontSize: 22, color: theme.colors.accent }}>{m.match_score}</Txt>
                  </View>
                </GlassCard>
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function Stat({ icon, label }: { icon: any; label: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={13} color={theme.colors.textDim} />
      <Txt variant="label" style={{ color: theme.colors.textDim, marginLeft: 6 }}>{label}</Txt>
    </View>
  );
}

function Nearby({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={styles.nearbyRow}>
      <Ionicons name={icon} size={13} color={theme.colors.textDim} />
      <Txt variant="label" style={{ color: theme.colors.textDim, marginLeft: 8, flex: 1 }}>{text}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20 },
  iconBtn: {
    width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.colors.surfaceGlass, borderWidth: 1, borderColor: theme.colors.border,
  },
  summary: { marginBottom: 20 },
  summaryRow: { flexDirection: "row", gap: 16 },
  propCard: { overflow: "hidden", marginBottom: 20, minHeight: 520 },
  propCardSel: { borderColor: theme.colors.accent },
  propImg: { position: "absolute", top: 0, left: 0, right: 0, height: 260 },
  propGrad: { position: "absolute", top: 80, left: 0, right: 0, height: 260 },
  propOverlay: { padding: 16, flexDirection: "row", justifyContent: "space-between" },
  priceLine: { alignItems: "flex-start", marginBottom: 4 },
  priceTag: { fontSize: 28, letterSpacing: -1, marginTop: 2 },
  locRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  statusPill: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1,
  },
  roiPill: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.35)", backgroundColor: "rgba(106,123,255,0.14)",
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  propBody: { padding: 20, paddingTop: 220 },
  propStats: { flexDirection: "row", gap: 14, marginTop: 14 },
  stat: { flexDirection: "row", alignItems: "center" },
  thumb: { width: 60, height: 60, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border },
  videoThumb: { backgroundColor: theme.colors.surfaceElevated, alignItems: "center", justifyContent: "center" },
  propFoot: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end",
    marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  dispatchBtn: {
    flexDirection: "row", alignItems: "center", alignSelf: "flex-start", marginTop: 16,
    paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 12, borderWidth: 1, borderColor: "rgba(106,123,255,0.4)", backgroundColor: "rgba(106,123,255,0.12)",
  },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 24, marginBottom: 12 },
  amenity: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceGlass,
  },
  nearbyRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6 },
  matchCard: { flexDirection: "row", alignItems: "center", marginBottom: 8, paddingVertical: 14 },
  matchScore: {
    alignItems: "center", paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 14, borderWidth: 1, borderColor: "rgba(106,123,255,0.35)", backgroundColor: "rgba(106,123,255,0.10)",
  },
});
