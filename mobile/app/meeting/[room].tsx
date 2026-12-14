import { useMemo, useRef, useState, type ComponentType, type Ref } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import {
  WebView,
  type WebViewMessageEvent,
  type WebViewProps,
} from "react-native-webview";

const SafeWebView = WebView as unknown as ComponentType<
  WebViewProps & { ref?: Ref<WebView> }
>;
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/stores/authStore";
import { COLORS } from "@/theme/tokens";

const WEB_BASE_URL = (
  process.env.EXPO_PUBLIC_WEB_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export default function LiveKitMeetingWebViewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ room?: string; title?: string }>();
  const { user, profile } = useAuthStore();
  const webViewRef = useRef<WebView>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const room = String(params.room || "").trim();
  const headerTitle = params.title ? String(params.title) : "Online Meeting";

  const displayName =
    profile?.full_name || user?.email?.split("@")[0] || "Pengguna";

  const meetingUrl = useMemo(() => {
    const query = new URLSearchParams({
      username: displayName,
      userId: user?.id || `mobile-${Date.now()}`,
    }).toString();
    return `${WEB_BASE_URL}/meet/${encodeURIComponent(room)}?${query}`;
  }, [room, displayName, user?.id]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data);
      if (payload?.type === "MEETING_ENDED") {
        router.back();
      }
    } catch {
      // Ignore non-JSON postMessage events
    }
  };

  if (!room) {
    return (
      <View style={styles.center}>
        <Ionicons name="videocam-off-outline" size={36} color="#ef4444" />
        <Text style={styles.errorTitle}>Room Meeting Tidak Valid</Text>
        <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnText}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: headerTitle }} />

      {loadError ? (
        <View style={styles.center}>
          <Ionicons name="wifi-outline" size={38} color="#ef4444" />
          <Text style={styles.errorTitle}>Gagal Memuat Meeting</Text>
          <Text style={styles.errorSub}>
            {loadError}
            {"\n"}Pastikan EXPO_PUBLIC_WEB_URL mengarah ke server web yang aktif.
          </Text>
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.btn}
              onPress={() => {
                setLoadError(null);
                setLoading(true);
                webViewRef.current?.reload();
              }}
            >
              <Text style={styles.btnText}>Coba Lagi</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnGhost]}
              onPress={() => router.back()}
            >
              <Text style={styles.btnGhostText}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <SafeWebView
          ref={webViewRef}
          source={{ uri: meetingUrl }}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          allowsInlineMediaPlayback
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          mediaCapturePermissionGrantType="grant"
          startInLoadingState={false}
          onLoadStart={() => {
            setLoading(true);
            setLoadError(null);
          }}
          onLoadEnd={() => setLoading(false)}
          onError={(syntheticEvent) => {
            setLoading(false);
            setLoadError(
              syntheticEvent.nativeEvent.description ||
                "Tidak dapat terhubung ke halaman meeting."
            );
          }}
          onMessage={handleMessage}
        />
      )}

      {loading && !loadError && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#ffffff" />
          <Text style={styles.loadingText}>Menghubungkan ke LiveKit...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#09090b",
  },
  webview: {
    flex: 1,
    backgroundColor: "#09090b",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#09090b",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    color: "#e4e4e7",
    fontSize: 13,
    fontWeight: "600",
  },
  center: {
    flex: 1,
    backgroundColor: "#09090b",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  errorTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  errorSub: {
    color: "#a1a1aa",
    fontSize: 12.5,
    textAlign: "center",
    lineHeight: 18,
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  btn: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  btnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
  btnGhost: {
    backgroundColor: "#27272a",
  },
  btnGhostText: {
    color: "#e4e4e7",
    fontWeight: "700",
    fontSize: 13,
  },
});
