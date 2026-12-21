import { useEffect, useRef } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/theme/tokens";

WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  const router = useRouter();
  const url = Linking.useURL();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;

    async function handleIncomingUrl() {
      handledRef.current = true;
      try {
        const {
          data: { session: existing },
        } = await supabase.auth.getSession();

        if (!existing && url) {
          const fragment = url.includes("#") ? url.split("#")[1] : "";
          const query = url.includes("?")
            ? url.split("?")[1].split("#")[0]
            : "";
          const params = new URLSearchParams(fragment || query);
          const code = params.get("code");
          const accessToken = params.get("access_token");
          const refreshToken = params.get("refresh_token");

          if (code) {
            await supabase.auth.exchangeCodeForSession(code).catch(() => {});
          } else if (accessToken && refreshToken) {
            await supabase.auth
              .setSession({
                access_token: accessToken,
                refresh_token: refreshToken,
              })
              .catch(() => {});
          }
        }
      } finally {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        router.replace(session?.user ? "/(tabs)" : "/(auth)/login");
      }
    }

    const timer = setTimeout(handleIncomingUrl, 150);
    return () => clearTimeout(timer);
  }, [url, router]);

  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color={COLORS.navy} />
      <Text style={styles.text}>Menyelesaikan login Google...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  text: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
});
