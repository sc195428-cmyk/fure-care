import React from "react";
import { Tabs } from "expo-router";
import { View, StyleSheet, Platform } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { theme } from "@/src/theme";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const barHeight = 62;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: theme.colors.text,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600", letterSpacing: 0.3, marginBottom: 4 },
        tabBarStyle: {
          position: "absolute",
          height: barHeight + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom || 8,
          borderTopColor: theme.colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          backgroundColor: Platform.OS === "web" ? "rgba(10,12,22,0.92)" : "transparent",
        },
        tabBarBackground: () =>
          Platform.OS === "web" ? null : (
            <View style={StyleSheet.absoluteFill}>
              <BlurView tint="dark" intensity={70} style={StyleSheet.absoluteFill} />
              <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(5,6,11,0.72)" }]} />
            </View>
          ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Ops",
          tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" color={color} size={size ?? 22} />,
        }}
      />
      <Tabs.Screen
        name="calls"
        options={{
          title: "Calls",
          tabBarIcon: ({ color, size }) => <Ionicons name="radio-outline" color={color} size={size ?? 22} />,
        }}
      />
      <Tabs.Screen
        name="pipeline"
        options={{
          title: "CRM",
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size ?? 22} />,
        }}
      />
      <Tabs.Screen
        name="properties"
        options={{
          title: "Listings",
          tabBarIcon: ({ color, size }) => <Ionicons name="business-outline" color={color} size={size ?? 22} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: ({ color, size }) => <Ionicons name="apps-outline" color={color} size={size ?? 22} />,
        }}
      />
      {/* hide the old tab files that are still accessible via routes */}
      <Tabs.Screen name="employees" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
