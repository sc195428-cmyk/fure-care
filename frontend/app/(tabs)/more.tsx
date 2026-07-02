import React from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity, Image } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { useAuth } from "@/src/context/AuthContext";

const MODULES: { icon: any; title: string; sub: string; href: string; tint: string; testID: string }[] = [
  { icon: "stats-chart-outline", title: "Analytics", sub: "Funnel · Answer rate · Top agent", href: "/analytics", tint: "#22D3EE", testID: "more-analytics" },
  { icon: "paper-plane-outline", title: "Automation", sub: "WhatsApp · Email · Templates", href: "/automation", tint: "#34D399", testID: "more-automation" },
  { icon: "sparkles-outline", title: "Personality Studio", sub: "Maya · Senior Property Consultant", href: "/personality", tint: "#6A7BFF", testID: "more-personality" },
  { icon: "mic-outline", title: "Voice Studio", sub: "Clone, train & tune AI voices", href: "/voice", tint: "#8B5CF6", testID: "more-voice" },
  { icon: "people-outline", title: "AI Team", sub: "Manage 4 AI executives", href: "/(tabs)/employees", tint: "#FBBF24", testID: "more-team" },
  { icon: "git-branch-outline", title: "Call Flow", sub: "11-step AI conversation blueprint", href: "/call-flow", tint: "#F97316", testID: "more-callflow" },
  { icon: "settings-outline", title: "Settings", sub: "Workspace, integrations & billing", href: "/(tabs)/settings", tint: "#F43F5E", testID: "more-settings" },
];

export default function More() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();

  const initials = (user?.name || "?").split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    router.replace("/onboarding");
  };

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 120 + insets.bottom }]} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Txt variant="caption" style={{ color: theme.colors.textMuted }}>WORKSPACE</Txt>
              <Txt variant="h2" style={{ marginTop: 4 }}>More</Txt>
            </View>
          </View>

          <GlassCard style={styles.profileCard}>
            <View style={styles.avatar}>
              <Txt variant="h2" style={{ color: theme.colors.text }}>{initials}</Txt>
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Txt variant="h3" numberOfLines={1}>{user?.name || "Executive"}</Txt>
              <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>{user?.email}</Txt>
              <View style={styles.rolePill}>
                <Ionicons name="shield-checkmark" size={11} color={theme.colors.accent} />
                <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 6 }}>{(user?.role || "admin").toUpperCase()}</Txt>
              </View>
            </View>
          </GlassCard>

          <View style={styles.sectionLbl}><Txt variant="caption" style={{ color: theme.colors.textMuted }}>MODULES</Txt></View>

          {MODULES.map((m) => (
            <TouchableOpacity key={m.title} testID={m.testID} style={styles.moduleRow} activeOpacity={0.85} onPress={() => router.push(m.href as any)}>
              <GlassCard style={styles.moduleCard} padded={false}>
                <View style={styles.moduleInner}>
                  <View style={[styles.moduleIcon, { backgroundColor: `${m.tint}22`, borderColor: `${m.tint}55` }]}>
                    <Ionicons name={m.icon} size={20} color={m.tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyStrong">{m.title}</Txt>
                    <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{m.sub}</Txt>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={theme.colors.textFaint} />
                </View>
              </GlassCard>
            </TouchableOpacity>
          ))}

          <View style={styles.sectionLbl}><Txt variant="caption" style={{ color: theme.colors.textMuted }}>SESSION</Txt></View>
          <TouchableOpacity testID="more-signout" style={styles.moduleRow} activeOpacity={0.85} onPress={handleSignOut}>
            <GlassCard style={styles.moduleCard} padded={false}>
              <View style={styles.moduleInner}>
                <View style={[styles.moduleIcon, { backgroundColor: "rgba(244,63,94,0.14)", borderColor: "rgba(244,63,94,0.35)" }]}>
                  <Ionicons name="log-out-outline" size={18} color={theme.colors.danger} />
                </View>
                <Txt variant="bodyStrong" style={{ flex: 1, color: theme.colors.danger }}>Sign out</Txt>
              </View>
            </GlassCard>
          </TouchableOpacity>

          <Txt variant="caption" style={styles.footer}>FUTURE CARE AI VOICE OS · v1.0 · ENTERPRISE</Txt>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },
  header: { marginBottom: 20 },
  profileCard: { flexDirection: "row", alignItems: "center", paddingVertical: 18 },
  avatar: {
    width: 60, height: 60, borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  rolePill: {
    flexDirection: "row", alignItems: "center", alignSelf: "flex-start",
    marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.32)", backgroundColor: "rgba(106,123,255,0.1)",
  },
  sectionLbl: { marginTop: 24, marginBottom: 10, marginLeft: 4 },
  moduleRow: { marginBottom: 10 },
  moduleCard: { paddingVertical: 0 },
  moduleInner: { flexDirection: "row", alignItems: "center", padding: 16, gap: 14 },
  moduleIcon: {
    width: 42, height: 42, borderRadius: 12,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
  },
  footer: { textAlign: "center", marginTop: 40, color: theme.colors.textFaint },
});
