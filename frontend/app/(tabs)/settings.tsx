import React from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { useAuth } from "@/src/context/AuthContext";

export default function Settings() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    router.replace("/onboarding");
  };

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
          </View>

          <GlassCard style={styles.profileCard}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatar}>
                <Txt variant="h2" style={{ color: theme.colors.text }}>
                  {(user?.name || "?").split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase()}
                </Txt>
              </View>
              <View style={styles.avatarGlow} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt variant="h3" numberOfLines={1}>{user?.name || "Executive"}</Txt>
              <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }} numberOfLines={1}>{user?.email}</Txt>
              <View style={styles.rolePill}>
                <Ionicons name="shield-checkmark" size={11} color={theme.colors.accent} />
                <Txt variant="caption" style={{ color: theme.colors.accent, marginLeft: 6 }}>{(user?.role || "admin").toUpperCase()}</Txt>
              </View>
            </View>
          </GlassCard>

          <SectionLabel>PREFERENCES</SectionLabel>
          <GlassCard padded={false}>
            <Row icon="notifications-outline" label="Notifications" hint="Live call & lead alerts" />
            <Divider />
            <Row icon="moon-outline" label="Appearance" hint="Obsidian · Dark" />
            <Divider />
            <Row icon="language-outline" label="Language" hint="English (US)" />
          </GlassCard>

          <SectionLabel>AI WORKSPACE</SectionLabel>
          <GlassCard padded={false}>
            <Row icon="hardware-chip-outline" label="Model providers" hint="Claude · GPT-5.2 · Gemini" />
            <Divider />
            <Row icon="mic-outline" label="Voice engine" hint="ElevenLabs (bring your key)" />
            <Divider />
            <Row icon="link-outline" label="Integrations" hint="HubSpot · Zapier · Slack" />
          </GlassCard>

          <SectionLabel>ACCOUNT</SectionLabel>
          <GlassCard padded={false}>
            <Row icon="card-outline" label="Billing" hint="Enterprise plan" />
            <Divider />
            <Row icon="lock-closed-outline" label="Security" hint="SSO · 2FA" />
            <Divider />
            <TouchableOpacity testID="settings-signout-button" style={styles.rowBase} onPress={handleSignOut}>
              <View style={[styles.rowIcon, { backgroundColor: "rgba(244,63,94,0.14)", borderColor: "rgba(244,63,94,0.35)" }]}>
                <Ionicons name="log-out-outline" size={16} color={theme.colors.danger} />
              </View>
              <Txt variant="bodyStrong" style={{ flex: 1, color: theme.colors.danger }}>Sign out</Txt>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.textFaint} />
            </TouchableOpacity>
          </GlassCard>

          <Txt variant="caption" style={styles.footer}>FUTURE CARE AI VOICE OS · v1.0 · ENTERPRISE</Txt>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <Txt variant="caption" style={{ color: theme.colors.textMuted, marginTop: 24, marginBottom: 10, marginLeft: 4 }}>{children}</Txt>;
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: theme.colors.border, marginHorizontal: 16 }} />;
}

function Row({ icon, label, hint }: { icon: any; label: string; hint?: string }) {
  return (
    <TouchableOpacity style={styles.rowBase} activeOpacity={0.7}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={16} color={theme.colors.text} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="bodyStrong">{label}</Txt>
        {hint && <Txt variant="label" style={{ color: theme.colors.textDim, marginTop: 2 }}>{hint}</Txt>}
      </View>
      <Ionicons name="chevron-forward" size={16} color={theme.colors.textFaint} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 12 },
  header: { marginBottom: 20 },
  profileCard: { flexDirection: "row", alignItems: "center", gap: 16 },
  avatarWrap: { position: "relative" },
  avatar: {
    width: 60, height: 60, borderRadius: 20,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  avatarGlow: {
    position: "absolute", top: -8, left: -8, right: -8, bottom: -8, borderRadius: 24,
    backgroundColor: "rgba(106,123,255,0.14)", zIndex: -1,
  },
  rolePill: {
    flexDirection: "row", alignItems: "center", alignSelf: "flex-start",
    marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
    borderWidth: 1, borderColor: "rgba(106,123,255,0.32)", backgroundColor: "rgba(106,123,255,0.1)",
  },
  rowBase: {
    flexDirection: "row", alignItems: "center", padding: 16, gap: 14,
  },
  rowIcon: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: theme.colors.surfaceGlass,
    borderWidth: 1, borderColor: theme.colors.border,
    alignItems: "center", justifyContent: "center",
  },
  footer: { textAlign: "center", marginTop: 40, color: theme.colors.textFaint },
});
