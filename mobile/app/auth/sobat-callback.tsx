import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Linking from "expo-linking";
import { useAuthStore } from "@/stores/authStore";
import { verifyAndConsumeSsoState } from "@/modules/auth/sobatSso.service";
import { COLORS } from "@/theme/tokens";

export default function SobatCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    code?: string;
    state?: string;
    error?: string;
  }>();
  const url = Linking.useURL();
  const { completeSobatSso } = useAuthStore();
  const handledRef = useRef(false);
  const [statusText, setStatusText] = useState(
    "Menghubungkan akun Sobat-HR..."
  );

  useEffect(() => {
    if (handledRef.current) return;

    async function processCallback() {
      handledRef.current = true;

      let code = typeof params.code === "string" ? params.code : null;
      let state = typeof params.state === "string" ? params.state : null;
      let errorParam = typeof params.error === "string" ? params.error : null;

      if ((!code || !state) && url && url.includes("?")) {
        const query = url.split("?")[1].split("#")[0];
        const parsed = new URLSearchParams(query);
        code = code || parsed.get("code");
        state = state || parsed.get("state");
        errorParam = errorParam || parsed.get("error");
      }

      if (errorParam) {
        const message =
          errorParam === "cancelled"
            ? "Login Sobat-HR dibatalkan."
            : errorParam === "account_inactive"
              ? "Akun Sobat-HR Anda tidak aktif. Hubungi HRD."
              : "Login via Sobat-HR tidak dapat dilanjutkan.";
        Alert.alert("Info Sobat-HR", message);
        router.replace("/(auth)/login");
        return;
      }

      if (!code) {
        Alert.alert("Gagal SSO", "Kode verifikasi dari Sobat-HR tidak ditemukan.");
        router.replace("/(auth)/login");
        return;
      }

      const validState = await verifyAndConsumeSsoState(state);
      if (!validState) {
        Alert.alert(
          "Sesi Tidak Valid",
          "Permintaan login tidak cocok atau sudah kadaluarsa. Silakan coba lagi."
        );
        router.replace("/(auth)/login");
        return;
      }

      setStatusText("Menyinkronkan profil karyawan...");
      const res = await completeSobatSso(code);
      if (res.error) {
        Alert.alert("Gagal Masuk", res.error);
        router.replace("/(auth)/login");
        return;
      }

      router.replace("/(tabs)");
    }

    const timer = setTimeout(processCallback, 120);
    return () => clearTimeout(timer);
  }, [params.code, params.state, params.error, url, completeSobatSso, router]);

  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color={COLORS.navy} />
      <Text style={styles.text}>{statusText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingHorizontal: 24,
  },
  text: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textSecondary,
    textAlign: "center",
  },
});
