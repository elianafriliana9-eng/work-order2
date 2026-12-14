import { useEffect, useState } from "react";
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
  ASSET_CATEGORIES,
  HARDWARE_ISSUES,
  SOFTWARE_ISSUES,
} from "@/constants/domain";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";

type ServiceType =
  | "Perbaikan Hardware"
  | "Perbaikan Software"
  | "Pengadaan Baru"
  | "Mutasi / Pengembalian";

interface AssetOption {
  id: string;
  asset_tag: string;
  name: string;
  brand: string;
  category: string;
}

export default function AssetOrderScreen() {
  const router = useRouter();
  const { user, profile } = useAuthStore();
  const [serviceType, setServiceType] =
    useState<ServiceType>("Perbaikan Hardware");
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string>("");
  const [issueType, setIssueType] = useState<string>(HARDWARE_ISSUES[0]);
  const [assetCategory, setAssetCategory] = useState<string>(ASSET_CATEGORIES[0]);
  const [priority, setPriority] = useState<"P1" | "P2" | "P3">("P2");
  const [divisionLocation, setDivisionLocation] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isHardware = serviceType === "Perbaikan Hardware";
  const isSoftware = serviceType === "Perbaikan Software";
  const isRepair = isHardware || isSoftware;
  const issueOptions = isHardware ? HARDWARE_ISSUES : SOFTWARE_ISSUES;

  useEffect(() => {
    supabase
      .from("assets")
      .select("id, asset_tag, name, brand, category")
      .neq("status", "Afkir")
      .then(({ data }) => {
        if (data) setAssets(data as AssetOption[]);
      });
  }, []);

  useEffect(() => {
    if (isHardware) setIssueType(HARDWARE_ISSUES[0]);
    else if (isSoftware) setIssueType(SOFTWARE_ISSUES[0]);
  }, [isHardware, isSoftware]);

  const handleSubmit = async () => {
    if (!user) return;
    if (title.trim().length < 5 || description.trim().length < 10) {
      Alert.alert(
        "Lengkapi Form",
        "Judul minimal 5 karakter dan deskripsi minimal 10 karakter."
      );
      return;
    }

    try {
      setSubmitting(true);
      const reporterName =
        profile?.full_name || user.email?.split("@")[0] || "Pemohon";
      const linked = assets.find((a) => a.id === selectedAssetId);

      // 1. Catat di work_orders terlebih dahulu agar punya ID referensi
      const { data: woRow, error: woErr } = await supabase
        .from("work_orders")
        .insert([
          {
            user_id: user.id,
            title: title.trim(),
            brand: divisionLocation.trim() || "Head Office",
            category: "Asset",
            description: `[${serviceType}] ${
              linked ? `[${linked.asset_tag} - ${linked.name}] ` : ""
            }${isRepair ? `[${issueType}] ` : ""}\n\n${description.trim()}`,
            deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
              .toISOString()
              .split("T")[0],
            priority,
            status: "Open",
            meeting_type: null,
            platform: `${serviceType} (${assetCategory})`,
          },
        ])
        .select("id")
        .single();
      if (woErr) throw woErr;

      // 2. Jika Perbaikan Hardware / Software -> selalu simpan ke asset_repairs
      //    (baik dengan aset terdaftar maupun perangkat umum tanpa asset_id)
      if (isRepair) {
        const now = new Date().toISOString();
        const { error: repErr } = await supabase.from("asset_repairs").insert([
          {
            work_order_id: woRow?.id || null,
            asset_id: linked?.id || null,
            asset_tag: linked?.asset_tag || "UMUM",
            asset_name: linked?.name || assetCategory || "Perangkat Umum",
            asset_brand:
              linked?.brand || divisionLocation.trim() || "Head Office",
            asset_category: linked?.category || assetCategory,
            repair_category: isHardware ? "Hardware" : "Software",
            issue_type: issueType,
            issue_title: title.trim(),
            issue_description: description.trim(),
            priority,
            reported_by_id: user.id,
            reported_by: reporterName,
            reported_by_email: user.email || "",
            status: "Open",
            timeline: [
              {
                id: `tl-${Date.now()}`,
                timestamp: now,
                status: "Open",
                actor: reporterName,
                note: `Tiket perbaikan ${
                  isHardware ? "Hardware" : "Software"
                } diajukan via Mobile App`,
              },
            ],
          },
        ]);
        if (repErr) throw repErr;
      }

      Alert.alert(
        "Berhasil",
        "Tiket Manajemen Aset terkirim! Tim IT akan segera menentukan Target SLA & menangani permintaan Anda."
      );
      router.replace("/(tabs)/assets");
    } catch (err: any) {
      Alert.alert("Gagal", err?.message || "Gagal mengirim tiket aset");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, gap: 12 }}
    >
      <Text style={styles.label}>Jenis Layanan Aset *</Text>
      <View style={styles.grid}>
        {(
          [
            "Perbaikan Hardware",
            "Perbaikan Software",
            "Pengadaan Baru",
            "Mutasi / Pengembalian",
          ] as ServiceType[]
        ).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setServiceType(t)}
            style={[styles.typeCard, serviceType === t && styles.typeCardActive]}
          >
            <Text
              style={[
                styles.typeText,
                serviceType === t && styles.typeTextActive,
              ]}
            >
              {t}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isRepair && assets.length > 0 && (
        <>
          <Text style={styles.label}>Pilih Aset Bermasalah</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {assets.map((a) => (
                <TouchableOpacity
                  key={a.id}
                  onPress={() => {
                    setSelectedAssetId(a.id);
                    setAssetCategory(a.category);
                  }}
                  style={[
                    styles.chip,
                    selectedAssetId === a.id && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      selectedAssetId === a.id && styles.chipTextActive,
                    ]}
                  >
                    {a.asset_tag} • {a.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <Text style={styles.label}>
            Jenis Kendala ({isHardware ? "Hardware" : "Software"}) *
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {issueOptions.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  onPress={() => setIssueType(opt)}
                  style={[styles.chip, issueType === opt && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      issueType === opt && styles.chipTextActive,
                    ]}
                  >
                    {opt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </>
      )}

      <Text style={styles.label}>Tingkat Urgensi *</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {(["P1", "P2", "P3"] as const).map((p) => (
          <TouchableOpacity
            key={p}
            onPress={() => setPriority(p)}
            style={[styles.chip, priority === p && styles.chipActive]}
          >
            <Text
              style={[styles.chipText, priority === p && styles.chipTextActive]}
            >
              {p === "P1" ? "P1 Mendesak" : p === "P2" ? "P2 Normal" : "P3 Rendah"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Judul Singkat *</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Baterai Laptop Drop / Aplikasi ERP Error"
        value={title}
        onChangeText={setTitle}
      />

      <Text style={styles.label}>Divisi / Lokasi Ruangan</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: HQ Lt. 2 - Divisi Finance"
        value={divisionLocation}
        onChangeText={setDivisionLocation}
      />

      <Text style={styles.label}>Kronologi / Detail Permintaan *</Text>
      <TextInput
        style={[styles.input, { minHeight: 100, textAlignVertical: "top" }]}
        multiline
        placeholder="Jelaskan gejala kerusakan atau kebutuhan aset Anda..."
        value={description}
        onChangeText={setDescription}
      />

      <Text style={styles.note}>
        Target SLA pengerjaan akan ditetapkan langsung oleh Tim IT setelah tiket diterima.
      </Text>

      <TouchableOpacity
        style={styles.submitBtn}
        onPress={handleSubmit}
        disabled={submitting}
      >
        <Text style={styles.submitText}>
          {submitting ? "Mengirim..." : "Kirim Tiket Manajemen Aset"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f4f5" },
  label: { fontSize: 12, fontWeight: "700", color: "#3f3f46" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  typeCard: {
    width: "48%",
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    padding: 12,
  },
  typeCardActive: {
    borderColor: "#18181b",
    backgroundColor: "#18181b",
  },
  typeText: { fontSize: 12, fontWeight: "700", color: "#3f3f46" },
  typeTextActive: { color: "#ffffff" },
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
  note: { fontSize: 11, color: "#71717a", fontStyle: "italic" },
  submitBtn: {
    backgroundColor: "#18181b",
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
    marginBottom: 24,
  },
  submitText: { color: "#ffffff", fontWeight: "800", fontSize: 15 },
});
