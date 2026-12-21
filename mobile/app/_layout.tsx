import { useEffect, useState } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { DigiCareSplashScreen } from "@/components/navigation/DigiCareSplashScreen";
import { useAuthStore } from "@/stores/authStore";

export default function RootLayout() {
  const { user, initialized, init } = useAuthStore();
  const [minSplashDone, setMinSplashDone] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    init();
    const timer = setTimeout(() => setMinSplashDone(true), 1200);
    return () => clearTimeout(timer);
  }, [init]);

  useEffect(() => {
    if (!initialized || !minSplashDone) return;
    const inAuthGroup = segments[0] === "(auth)" || segments[0] === "auth";
    if (!user && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (user && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [user, initialized, minSplashDone, segments, router]);

  if (!initialized || !minSplashDone) {
    return <DigiCareSplashScreen />;
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="auth/callback" />
        <Stack.Screen name="auth/sobat-callback" />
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
