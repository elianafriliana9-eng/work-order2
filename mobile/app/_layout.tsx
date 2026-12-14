import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useAuthStore } from "@/stores/authStore";

export default function RootLayout() {
  const { user, initialized, init } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!initialized) return;
    const inAuthGroup = segments[0] === "(auth)";
    if (!user && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (user && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [user, initialized, segments, router]);

  if (!initialized) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#f8fafc",
        }}
      >
        <ActivityIndicator size="large" color="#18181b" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="order/design"
          options={{ headerShown: true, title: "Tiket Design" }}
        />
        <Stack.Screen
          name="order/asset"
          options={{ headerShown: true, title: "Tiket Manajemen Aset" }}
        />
        <Stack.Screen
          name="order/software-dev"
          options={{ headerShown: true, title: "Tiket Software Development" }}
        />
        <Stack.Screen
          name="meeting/[room]"
          options={{
            headerShown: true,
            title: "Online Meeting",
            headerStyle: { backgroundColor: "#09090b" },
            headerTintColor: "#ffffff",
          }}
        />
        <Stack.Screen
          name="repair-chat/[id]"
          options={{
            headerShown: true,
            title: "Chat Tiket Perbaikan",
          }}
        />
        <Stack.Screen
          name="ticket/[id]"
          options={{
            headerShown: true,
            title: "Detail Tiket",
          }}
        />
      </Stack>
    </>
  );
}
