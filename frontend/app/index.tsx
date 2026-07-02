import { useEffect } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/context/AuthContext";
import BackgroundGradient from "@/src/components/BackgroundGradient";
import Txt from "@/src/components/Txt";
import { theme } from "@/src/theme";

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (user) router.replace("/(tabs)");
    else router.replace("/onboarding");
  }, [user, loading]);

  return (
    <View style={styles.wrap} testID="app-splash">
      <BackgroundGradient />
      <View style={styles.center}>
        <Txt variant="caption" style={styles.brand}>FUTURE CARE</Txt>
        <Txt variant="h1" style={styles.title}>AI Voice OS</Txt>
        <ActivityIndicator color={theme.colors.accent} style={{ marginTop: 24 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: theme.colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  brand: { color: theme.colors.accent, marginBottom: 12 },
  title: { fontSize: 40 },
});
