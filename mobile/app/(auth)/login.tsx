import { useState } from "react";
import {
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

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signInWithGoogleWebAuth, signInWithEmail, loading } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleGoogleLogin = async () => {
    const res = await signInWithGoogleWebAuth();
    if (res.error && res.error !== "Login dibatalkan") {
      Alert.alert("Gagal Login Google", res.error);
    }
  };

  const handleEmailLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Perhatian", "Masukkan email dan password Anda.");
      return;
    }
    const res = await signInWithEmail(email, password);
    if (res.error) {
      Alert.alert("Login Gagal", res.error);
    }
  };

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
              paddingTop: insets.top + 48,
              paddingBottom: Math.max(insets.bottom, 24) + 20,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* App Name only (icon & description removed) */}
          <View style={styles.header}>
            <Text style={styles.title}>DigiCare</Text>
          </View>

          {/* Illustration above login form */}
          <View style={styles.illustrationWrap}>
            <Image
              source={require("../../assets/images/login-illustration.png")}
              style={styles.illustration}
              resizeMode="contain"
            />
          </View>

          {/* Form section */}
          <View style={styles.formSection}>
            <TouchableOpacity
              style={styles.googleBtn}
              onPress={handleGoogleLogin}
              disabled={loading}
            >
              <Ionicons name="logo-google" size={18} color="#fff" />
              <Text style={styles.googleBtnText}>
                {loading ? "Memproses..." : "Masuk dengan Google (Web Auth)"}
              </Text>
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>atau email perusahaan</Text>
              <View style={styles.divider} />
            </View>

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#9ca3af"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <TouchableOpacity
              style={styles.emailBtn}
              onPress={handleEmailLogin}
              disabled={loading}
            >
              <Text style={styles.emailBtnText}>Masuk dengan Email</Text>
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
    ...StyleSheet.absoluteFillObject,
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
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: "800",
    color: "#18181b",
    letterSpacing: -0.6,
    textAlign: "center",
  },
  illustrationWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  illustration: {
    width: 220,
    height: 240,
  },
  formSection: {
    marginTop: 4,
  },
  googleBtn: {
    backgroundColor: "#18181b",
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
  },
  googleBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
    gap: 10,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(24, 24, 27, 0.12)",
  },
  dividerText: {
    fontSize: 11,
    color: "#71717a",
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderColor: "rgba(24, 24, 27, 0.1)",
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: "#18181b",
    marginBottom: 12,
  },
  emailBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "rgba(24, 24, 27, 0.14)",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  emailBtnText: {
    color: "#18181b",
    fontWeight: "700",
    fontSize: 14,
  },
});
