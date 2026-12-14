import { useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  BRAND_OPTIONS,
  canRequestDevelopment,
  DEV_TASK_TYPES,
} from "@/constants/domain";
import { DateTimeField } from "@/components/molecules/DateTimeField";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";

export default function SoftwareDevOrderScreen() {
  const router = useRouter();
  const { user, profile } = useAuthStore();
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState<string>(BRAND_OPTIONS[0]);
  const [taskType, setTaskType] = useState<string>(DEV_TASK_TYPES[0]);
  const [platform, setPlatform] = useState("Web");
  const [moduleAffected, setModuleAffected] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
  );
  const [submitting, setSubmitting] = useState(false);

  if (!canRequestDevelopment(profile?.role)) {
    return (
      <View style={styles.blockedBox}>
        <Text style={styles.blockedTitle}>Akses Terbatas</Text>
        <Text style={styles.blockedSub}>
          Pengajuan Software Development hanya tersedia untuk role Divisi / Manajemen.
        </Text>
      </View>
    );
  }

  const handleSubmit = async () => {
    if (!user) return;
    if (title.trim().length < 5 || description.trim().length < 15) {
      Alert.alert(
        "Lengkapi Form",
        "Judul minimal 5 karakter dan deskripsi teknis minimal 15 karakter."
      );
      return;
    }

    try {
      setSubmitting(true);
      const { error } = await supabase.from("work_orders").insert([
        {
          user_id: user.id,
          title: title.trim(),
          brand,
          category: "Programming",
          task_type: taskType,
          platform: platform.trim(),
          module_affected: moduleAffected.trim() || null,
          description: description.trim(),
          deadline,
          priority: "P2",
          status: "Open",
        },
      ]);
      if (error) throw error;
      Alert.alert("Berhasil", "Tiket Software Development berhasil dikirim!");
      router.replace("/(tabs)");
    } catch (err: any) {
      Alert.alert("Gagal", err?.message || "Gagal mengirim tiket");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, gap: 12 }}
    >
      <Text style={styles.label}>Judul Pekerjaan *</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Tambah Fitur Export Excel Laporan Bulanan"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Tipe Pekerjaan *</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {DEV_TASK_TYPES.map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTaskType(t)}
            style={[styles.chip, taskType === t && styles.chipActive]}
          >
            <Text
              style={[styles.chipText, taskType === t && styles.chipTextActive]}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Brand / Divisi *</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {BRAND_OPTIONS.map((b) => (
            <TouchableOpacity
              key={b}
              onPress={() => setBrand(b)}
              style={[styles.chip, brand === b && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, brand === b && styles.chipTextActive]}
              >
                {b}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Text style={styles.label}>Platform *</Text>
      <TextInput
        style={styles.input}
        placeholder="Web / Mobile / API / Database"
        value={platform}
        onChangeText={setPlatform}
      />

      <Text style={styles.label}>Modul / Sistem Terkait (Opsional)</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Modul Inventory, Payment API"
        value={moduleAffected}
        onChangeText={setModuleAffected}
      />

      <Text style={styles.label}>Target Deadline *</Text>
      <DateTimeField
        mode="date"
        value={deadline}
        onChange={setDeadline}
        placeholder="Pilih tanggal deadline"
        minimumDate={new Date()}
      />

      <Text style={styles.label}>Deskripsi Teknis / User Flow *</Text>
      <TextInput
        style={[styles.input, { minHeight: 110, textAlignVertical: "top" }]}
        multiline
        placeholder="Jelaskan alur kerja, kebutuhan bisnis, atau langkah reproduksi bug..."
        value={description}
        onChangeText={setDescription}
      />

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmit}
        disabled={submitting}
      >
        <Text style={styles.submitText}>
          {submitting ? "Mengirim..." : "Kirim Tiket Software Development"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f4f5" },
  label: { fontSize: 12, fontWeight: "700", color: "#3f3f46" },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  chipActive: { backgroundColor: "#18181b", borderColor: "#18181b" },
  chipText: { fontSize: 12, fontWeight: "600", color: "#52525b" },
  chipTextActive: { color: "#ffffff" },
  submitBtn: {
    backgroundColor: "#18181b",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 24,
  },
  submitText: { color: "#ffffff", fontWeight: "800", fontSize: 15 },
  blockedBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#f4f4f5",
  },
  blockedTitle: { fontSize: 18, fontWeight: "800", color: "#18181b" },
  blockedSub: {
    fontSize: 13,
    color: "#71717a",
    textAlign: "center",
    marginTop: 6,
  },
});
