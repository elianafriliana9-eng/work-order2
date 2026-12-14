import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { canRequestDesign, canRequestDevelopment } from "@/constants/domain";
import { useAuthStore } from "@/stores/authStore";

export default function NewOrderHubScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const allowDesign = canRequestDesign(profile?.role);
  const allowDev = canRequestDevelopment(profile?.role);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      <Text style={styles.heading}>Pilih Kategori Request</Text>
      <Text style={styles.sub}>
        Form setiap modul sudah disesuaikan dengan kebutuhan tim agar permintaan Anda langsung diproses.
      </Text>

      {/* 1. Design (Divisi / Manajemen Only) */}
      {allowDesign ? (
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/order/design")}
        >
          <View style={[styles.iconBox, { backgroundColor: "#f4f4f5" }]}>
            <Ionicons name="color-palette-outline" size={24} color="#18181b" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Ticketing Design</Text>
            <Text style={styles.cardDesc}>
              Banner, katalog, video display, konten promosi, dan kebutuhan visual brand (Khusus Divisi / Manajemen).
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#a1a1aa" />
        </TouchableOpacity>
      ) : (
        <View style={[styles.card, { opacity: 0.55 }]}>
          <View style={[styles.iconBox, { backgroundColor: "#f4f4f5" }]}>
            <Ionicons name="lock-closed" size={22} color="#71717a" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Ticketing Design</Text>
            <Text style={styles.cardDesc}>
              Pengajuan Ticketing Design hanya tersedia untuk akun Divisi / Manajemen.
            </Text>
          </View>
        </View>
      )}

      {/* 2. Manajemen Aset (User & Management) */}
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push("/order/asset")}
      >
        <View style={[styles.iconBox, { backgroundColor: "#f4f4f5" }]}>
          <Ionicons name="hardware-chip-outline" size={24} color="#18181b" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>Manajemen Aset & Perbaikan</Text>
          <Text style={styles.cardDesc}>
            Lapor perbaikan Hardware & Software, pengadaan aset baru, atau mutasi perangkat.
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#a1a1aa" />
      </TouchableOpacity>

      {/* 3. Software Development (Divisi / Manajemen Only) */}
      {allowDev ? (
        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push("/order/software-dev")}
        >
          <View style={[styles.iconBox, { backgroundColor: "#f4f4f5" }]}>
            <Ionicons name="code-slash-outline" size={24} color="#18181b" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Software Development</Text>
            <Text style={styles.cardDesc}>
              Bug fix, fitur baru, maintenance sistem, atau bangun aplikasi baru (Khusus Divisi / Manajemen).
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#a1a1aa" />
        </TouchableOpacity>
      ) : (
        <View style={[styles.card, { opacity: 0.55 }]}>
          <View style={[styles.iconBox, { backgroundColor: "#f4f4f5" }]}>
            <Ionicons name="lock-closed" size={22} color="#71717a" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Software Development</Text>
            <Text style={styles.cardDesc}>
              Pengajuan Software Development hanya tersedia untuk akun Divisi / Manajemen.
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f4f5" },
  heading: { fontSize: 20, fontWeight: "800", color: "#18181b" },
  sub: { fontSize: 13, color: "#71717a", marginBottom: 4, lineHeight: 19 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#ffffff",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: "#18181b" },
  cardDesc: { fontSize: 12, color: "#71717a", marginTop: 3, lineHeight: 17 },
});
