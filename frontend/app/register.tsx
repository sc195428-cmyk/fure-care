import React, { useState } from "react";
import { View, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import GlassCard from "@/src/components/GlassCard";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";
import { useAuth } from "@/src/context/AuthContext";

export default function Register() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !password) return setError("Fill all fields");
    if (password.length < 6) return setError("Password must be at least 6 characters");
    setError(null);
    setLoading(true);
    try {
      await signUp(name.trim(), email.trim(), password);
      router.replace("/onboarding-wizard");
    } catch (e: any) {
      setError(e.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <BackgroundGradient />
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="register-back-button" style={styles.back} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
          </TouchableOpacity>

          <Txt variant="caption" style={styles.eyebrow}>NEW WORKSPACE</Txt>
          <Txt variant="h1" style={styles.title}>Deploy your{"\n"}AI workforce</Txt>
          <Txt variant="body" style={styles.sub}>
            Onboard in seconds. Your AI executives are pre-trained, ready to work.
          </Txt>

          <GlassCard style={styles.card}>
            <Field label="FULL NAME">
              <TextInput
                testID="register-name-input"
                value={name}
                onChangeText={setName}
                placeholder="Alexander Reyes"
                placeholderTextColor={theme.colors.textFaint}
                style={styles.input}
              />
            </Field>
            <View style={styles.divider} />
            <Field label="WORK EMAIL">
              <TextInput
                testID="register-email-input"
                value={email}
                onChangeText={setEmail}
                placeholder="you@company.com"
                placeholderTextColor={theme.colors.textFaint}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />
            </Field>
            <View style={styles.divider} />
            <Field label="PASSWORD">
              <TextInput
                testID="register-password-input"
                value={password}
                onChangeText={setPassword}
                placeholder="Minimum 6 characters"
                placeholderTextColor={theme.colors.textFaint}
                secureTextEntry
                style={styles.input}
              />
            </Field>
          </GlassCard>

          {error && (
            <Txt testID="register-error-text" variant="label" style={styles.error}>{error}</Txt>
          )}

          <TouchableOpacity
            testID="register-submit-button"
            style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.9}
          >
            {loading ? (
              <ActivityIndicator color="#05060B" />
            ) : (
              <>
                <Txt variant="bodyStrong" style={{ color: "#05060B" }}>Create workspace</Txt>
                <Ionicons name="arrow-forward" size={18} color="#05060B" style={{ marginLeft: 8 }} />
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity testID="register-goto-login-button" onPress={() => router.replace("/login")} style={styles.altLink}>
            <Txt variant="label" style={{ color: theme.colors.textDim }}>
              Already onboard? <Txt variant="bodyStrong" style={{ color: theme.colors.accent }}>Sign in</Txt>
            </Txt>
          </TouchableOpacity>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Txt variant="caption" style={{ color: theme.colors.textMuted, marginBottom: 8 }}>{label}</Txt>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  safe: { flex: 1, paddingHorizontal: 24 },
  scroll: { paddingBottom: 40, paddingTop: 8 },
  back: {
    width: 40, height: 40, borderRadius: 12,
    borderWidth: 1, borderColor: theme.colors.border,
    alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.surfaceGlass,
    marginBottom: 24,
  },
  eyebrow: { color: theme.colors.accent, marginBottom: 12 },
  title: { fontSize: 34, lineHeight: 38, marginBottom: 12 },
  sub: { marginBottom: 32, maxWidth: 320 },
  card: { paddingVertical: 6 },
  field: { paddingHorizontal: 20, paddingVertical: 14 },
  input: { color: theme.colors.text, fontSize: 16, paddingVertical: 4, letterSpacing: -0.2 },
  divider: { height: 1, backgroundColor: theme.colors.border, marginHorizontal: 20 },
  error: { color: theme.colors.danger, marginTop: 14 },
  primaryBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: "#FFFFFF", paddingVertical: 16, borderRadius: 14, marginTop: 24,
  },
  altLink: { alignItems: "center", marginTop: 20 },
});
