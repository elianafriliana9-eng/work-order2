import { ComponentRef, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/stores/authStore";
import { launchSobatHrSso } from "@/modules/auth/sobatSso.service";
import { COLORS, RADII } from "@/theme/tokens";

type AuthMode = "sobat" | "internal";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signInWithSobatCredentials, signInWithEmail, loading } =
    useAuthStore();

  const [mode, setMode] = useState<AuthMode>("sobat");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [launchingSso, setLaunchingSso] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState(false);
  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const handleSobatOneTap = async () => {
    setLaunchingSso(true);
    setFallbackNotice(false);
    try {
      const res = await launchSobatHrSso();
      if (!res.launched) {
        if (res.reason === "NOT_INSTALLED") {
          setMode("sobat");
          setFallbackNotice(true);
          setTimeout(() => emailInputRef.current?.focus(), 150);
        } else if (res.error) {
          Alert.alert("Tidak Dapat Membuka Sobat-HR", res.error);
        }
      }
    } finally {
      setLaunchingSso(false);
    }
  };

  const handleCredentialLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Perhatian", "Masukkan email dan password Anda.");
      return;
    }

    const res =
      mode === "sobat"
        ? await signInWithSobatCredentials(email, password)
        : await signInWithEmail(email, password);

    if (res.error) {
      Alert.alert(
        mode === "sobat" ? "Login Sobat-HR Gagal" : "Login Gagal",
        res.error
      );
    }
  };

  const busy = loading || launchingSso;

  return (
    <View style={styles.root}>
      <Image
        source={require("../../assets/images/login-bg.jpg")}
        style={styles.bgImage}
        resizeMode="cover"
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: insets.top + 36,
              paddingBottom: Math.max(insets.bottom, 24) + 20,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>DigiCare</Text>
          </View>

          <View style={styles.illustrationWrap}>
            <Image
              source={require("../../assets/images/login-illustration.png")}
              style={styles.illustration}
              resizeMode="contain"
            />
          </View>

          <View style={styles.formSection}>
            {/* Primary 1-Tap SSO Button */}
            <TouchableOpacity
              style={[styles.sobatBtn, busy && styles.btnDisabled]}
              onPress={handleSobatOneTap}
              disabled={busy}
              activeOpacity={0.88}
            >
              {launchingSso ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Ionicons name="shield-checkmark" size={19} color="#ffffff" />
              )}
              <Text style={styles.sobatBtnText}>
                {launchingSso
                  ? "Membuka Sobat-HR..."
                  : "Masuk dengan Sobat-HR (1-Tap)"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.ssoHint}>
              Otomatis masuk tanpa mengetik password jika aplikasi Sobat-HR sudah terpasang.
            </Text>

            {fallbackNotice && (
              <View style={styles.noticeBox}>
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={COLORS.navy}
                />
                <Text style={styles.noticeText}>
                  Aplikasi Sobat-HR belum terpasang di perangkat ini. Masuk langsung
                  menggunakan Email & Password akun Sobat-HR Anda di bawah.
                </Text>
              </View>
            )}

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>atau masuk manual</Text>
              <View style={styles.divider} />
            </View>

            {/* Segmented Mode Toggle: Akun Sobat-HR vs Akun Internal */}
            <View style={styles.modeToggle}>
              <TouchableOpacity
                style={[
                  styles.modeChip,
                  mode === "sobat" && styles.modeChipActive,
                ]}
                onPress={() => setMode("sobat")}
                disabled={busy}
              >
                <Text
                  style={[
                    styles.modeChipText,
                    mode === "sobat" && styles.modeChipTextActive,
                  ]}
                >
                  Akun Sobat-HR
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeChip,
                  mode === "internal" && styles.modeChipActive,
                ]}
                onPress={() => setMode("internal")}
                disabled={busy}
              >
                <Text
                  style={[
                    styles.modeChipText,
                    mode === "internal" && styles.modeChipTextActive,
                  ]}
                >
                  Akun Internal
                </Text>
              </TouchableOpacity>
            </View>

            <TextInput
              ref={emailInputRef}
              style={styles.input}
              placeholder={
                mode === "sobat" ? "Email Sobat-HR" : "Email DigiCare / Demo"
              }
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              editable={!busy}
            />

            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Password"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                editable={!busy}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.emailBtn, busy && styles.btnDisabled]}
              onPress={handleCredentialLogin}
              disabled={busy}
              activeOpacity={0.88}
            >
              {loading ? (
                <ActivityIndicator size="small" color={COLORS.navy} />
              ) : (
                <Text style={styles.emailBtnText}>
                  {mode === "sobat"
                    ? "Masuk dengan Akun Sobat-HR"
                    : "Masuk dengan Akun Internal"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f0f0f0",
  },
  flex: {
    flex: 1,
  },
  bgImage: {
    ...StyleSheet.absoluteFill,
    width: "100%",
    height: "100%",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  header: {
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: COLORS.navy,
    letterSpacing: -0.6,
    textAlign: "center",
  },
  illustrationWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  illustration: {
    width: 190,
    height: 205,
  },
  formSection: {
    marginTop: 2,
  },
  sobatBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: RADII.md,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 4,
  },
  sobatBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  ssoHint: {
    marginTop: 8,
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 16,
  },
  noticeBox: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    borderRadius: RADII.sm,
    padding: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.navyDark,
    lineHeight: 17,
    fontWeight: "500",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
    gap: 10,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(24, 24, 27, 0.12)",
  },
  dividerText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: "600",
  },
  modeToggle: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderRadius: RADII.sm,
    padding: 3,
    borderWidth: 1,
    borderColor: "rgba(24, 24, 27, 0.08)",
    marginBottom: 12,
  },
  modeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  modeChipActive: {
    backgroundColor: COLORS.navy,
  },
  modeChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  modeChipTextActive: {
    color: "#ffffff",
  },
  input: {
    borderWidth: 1,
    borderColor: "rgba(24, 24, 27, 0.1)",
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderRadius: RADII.md,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 14,
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(24, 24, 27, 0.1)",
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderRadius: RADII.md,
    marginBottom: 12,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  eyeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  emailBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: COLORS.navy,
    borderRadius: RADII.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  emailBtnText: {
    color: COLORS.navy,
    fontWeight: "700",
    fontSize: 14,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});
