import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  ASSET_CATEGORIES,
  HARDWARE_ISSUES,
  SOFTWARE_ISSUES,
} from "@/constants/domain";
import {
  CategoryPickerModal,
  SERVICE_CARDS,
  ServiceTypeGrid,
  UrgencySelector,
  fetchActiveUserAssets,
  submitAssetOrder,
  type AssetOption,
  type ServiceType,
  type UrgencyLevel,
} from "@/modules/asset-order";
import { useAuthStore } from "@/stores/authStore";
import { COLORS, RADII } from "@/theme/tokens";

export default function AssetOrderScreen() {
  const router = useRouter();
  const { user, profile } = useAuthStore();

  const [serviceType, setServiceType] =
    useState<ServiceType>("Perbaikan Hardware");
  const [assets, setAssets] = useState<AssetOption[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [issueType, setIssueType] = useState<string>(HARDWARE_ISSUES[0]);
  const [customIssueType, setCustomIssueType] = useState("");
  const [assetCategory, setAssetCategory] = useState<string>(
    ASSET_CATEGORIES[0]
  );
  const [customAssetCategory, setCustomAssetCategory] = useState("");
  const [dropdownTarget, setDropdownTarget] = useState<
    "asset_category" | "issue_type" | null
  >(null);
  const [priority, setPriority] = useState<UrgencyLevel>("P2");
  const [divisionLocation, setDivisionLocation] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isHardware = serviceType === "Perbaikan Hardware";
  const isSoftware = serviceType === "Perbaikan Software";
  const isRepair = isHardware || isSoftware;
  const issueOptions = [
    ...(isHardware ? HARDWARE_ISSUES : SOFTWARE_ISSUES),
    "Lainnya (Tulis Sendiri)",
  ];
  const isCustomIssue =
    issueType === "Lainnya (Tulis Sendiri)" ||
    issueType.toLowerCase().includes("lainnya");
  const isCustomAssetCategory = assetCategory === "Lainnya";
  const effectiveIssueType =
    isCustomIssue && customIssueType.trim()
      ? customIssueType.trim()
      : issueType;
  const effectiveAssetCategory =
    isCustomAssetCategory && customAssetCategory.trim()
      ? customAssetCategory.trim()
      : assetCategory;

  const activeServiceMeta =
    SERVICE_CARDS.find((c) => c.id === serviceType) || SERVICE_CARDS[0];

  const heroTitle =
    serviceType === "Pengadaan Baru"
      ? "Butuh perangkat baru?"
      : serviceType === "Mutasi / Pengembalian"
      ? "Mau mutasi atau return aset?"
      : "Ada kendala perangkat?";

  useEffect(() => {
    fetchActiveUserAssets().then(setAssets);
  }, []);

  useEffect(() => {
    if (isHardware) {
      setIssueType(HARDWARE_ISSUES[0]);
      setCustomIssueType("");
    } else if (isSoftware) {
      setIssueType(SOFTWARE_ISSUES[0]);
      setCustomIssueType("");
    }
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
      await submitAssetOrder({
        userId: user.id,
        userEmail: user.email || "",
        reporterName:
          profile?.full_name || user.email?.split("@")[0] || "Pemohon",
        serviceType,
        linkedAsset: assets.find((a) => a.id === selectedAssetId),
        assetCategory: effectiveAssetCategory,
        issueType: effectiveIssueType,
        priority,
        divisionLocation,
        title,
        description,
      });

      Alert.alert(
        "Tiket Terkirim!",
        "Tim IT Support sudah menerima laporanmu. Kamu langsung bisa pantau progres & Open Chat di menu Aset / Tiket Saya."
      );
      router.replace("/(tabs)/assets");
    } catch (err: any) {
      Alert.alert("Gagal", err?.message || "Gagal mengirim tiket aset");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroIconWrap}>
            <Ionicons name={activeServiceMeta.icon} size={24} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>{heroTitle}</Text>
            <Text style={styles.heroSub}>
              Isi detail singkat di bawah, tim IT Support siap bantu & chat
              langsung terbuka!
            </Text>
          </View>
        </View>

        {/* Step 1: Pilih Layanan */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>1</Text>
            </View>
            <Text style={styles.sectionTitle}>Pilih Jenis Layanan</Text>
          </View>
          <ServiceTypeGrid value={serviceType} onChange={setServiceType} />
        </View>

        {/* Step 2: Kategori Perangkat & Kendala */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>2</Text>
            </View>
            <Text style={styles.sectionTitle}>
              {isRepair ? "Kategori Perangkat & Kendala" : "Kategori Perangkat"}
            </Text>
          </View>

          {isRepair && assets.length > 0 && (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Pilih Aset Kamu (Opsional)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.chipRow}>
                  {assets.map((a) => {
                    const active = selectedAssetId === a.id;
                    return (
                      <TouchableOpacity
                        key={a.id}
                        onPress={() => {
                          setSelectedAssetId(active ? "" : a.id);
                          setAssetCategory(a.category);
                        }}
                        style={[styles.chip, active && styles.chipActive]}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name="laptop-outline"
                          size={14}
                          color={active ? "#ffffff" : COLORS.navy}
                        />
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}
                        >
                          {a.asset_tag} · {a.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kategori Perangkat *</Text>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => setDropdownTarget("asset_category")}
              activeOpacity={0.8}
            >
              <View style={styles.dropdownLeft}>
                <Ionicons name="layers-outline" size={16} color={COLORS.navy} />
                <Text style={styles.dropdownValue} numberOfLines={1}>
                  {assetCategory}
                </Text>
              </View>
              <Ionicons
                name="chevron-down"
                size={18}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
            {isCustomAssetCategory && (
              <View style={styles.inputBox}>
                <Ionicons
                  name="create-outline"
                  size={16}
                  color={COLORS.textMuted}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="Tulis kategori perangkat lainnya..."
                  placeholderTextColor={COLORS.textMuted}
                  value={customAssetCategory}
                  onChangeText={setCustomAssetCategory}
                />
              </View>
            )}
          </View>

          {isRepair && (
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>
                Kategori Kendala ({isHardware ? "Hardware" : "Software"}) *
              </Text>
              <TouchableOpacity
                style={styles.dropdownTrigger}
                onPress={() => setDropdownTarget("issue_type")}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownLeft}>
                  <Ionicons
                    name={
                      isHardware
                        ? "hardware-chip-outline"
                        : "code-slash-outline"
                    }
                    size={16}
                    color={COLORS.navy}
                  />
                  <Text style={styles.dropdownValue} numberOfLines={1}>
                    {issueType}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              <View style={styles.inputBox}>
                <Ionicons
                  name="pricetag-outline"
                  size={16}
                  color={COLORS.textMuted}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder={
                    isCustomIssue
                      ? "Tulis kategori kendala kamu di sini..."
                      : "Detail kategori tambahan (opsional)..."
                  }
                  placeholderTextColor={COLORS.textMuted}
                  value={customIssueType}
                  onChangeText={setCustomIssueType}
                />
              </View>
            </View>
          )}
        </View>

        {/* Step 3: Tingkat Urgensi */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>3</Text>
            </View>
            <Text style={styles.sectionTitle}>Seberapa Mendesak?</Text>
          </View>
          <UrgencySelector value={priority} onChange={setPriority} />
        </View>

        {/* Step 4: Ceritakan Detail */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.stepPill}>
              <Text style={styles.stepPillText}>4</Text>
            </View>
            <Text style={styles.sectionTitle}>Ceritakan Detailnya</Text>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Judul Singkat *</Text>
            <View style={styles.inputBox}>
              <Ionicons
                name="create-outline"
                size={16}
                color={COLORS.textMuted}
              />
              <TextInput
                style={styles.inputField}
                placeholder="Contoh: Printer Lt. 2 tidak bisa cetak"
                placeholderTextColor={COLORS.textMuted}
                value={title}
                onChangeText={setTitle}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Divisi / Lokasi Ruangan</Text>
            <View style={styles.inputBox}>
              <Ionicons
                name="location-outline"
                size={16}
                color={COLORS.textMuted}
              />
              <TextInput
                style={styles.inputField}
                placeholder="Contoh: HQ Lt. 2 - Divisi Finance"
                placeholderTextColor={COLORS.textMuted}
                value={divisionLocation}
                onChangeText={setDivisionLocation}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Kronologi / Detail Permintaan *</Text>
            <TextInput
              style={styles.textArea}
              multiline
              placeholder="Ceritakan gejala kerusakan atau kebutuhan perangkatmu..."
              placeholderTextColor={COLORS.textMuted}
              value={description}
              onChangeText={setDescription}
            />
          </View>
        </View>

        {/* Friendly Chat + SLA Info Banner */}
        <View style={styles.tipBanner}>
          <Ionicons name="chatbubble-ellipses" size={18} color={COLORS.navy} />
          <Text style={styles.tipText}>
            Setelah tiket terkirim, <Text style={styles.tipBold}>Open Chat</Text>{" "}
            dengan IT Support langsung aktif & Target SLA segera ditentukan.
          </Text>
        </View>

        {/* Submit CTA */}
        <TouchableOpacity
          style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.85}
        >
          <Ionicons name="paper-plane" size={17} color="#ffffff" />
          <Text style={styles.submitText}>
            {submitting ? "Mengirim Tiket..." : "Kirim Tiket Sekarang"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <CategoryPickerModal
        visible={dropdownTarget !== null}
        title={
          dropdownTarget === "asset_category"
            ? "Pilih Kategori Perangkat"
            : `Pilih Kategori Kendala (${isHardware ? "Hardware" : "Software"})`
        }
        options={
          dropdownTarget === "asset_category"
            ? ASSET_CATEGORIES
            : issueOptions
        }
        selectedValue={
          dropdownTarget === "asset_category" ? assetCategory : issueType
        }
        onSelect={(opt) => {
          if (dropdownTarget === "asset_category") {
            setAssetCategory(opt);
            if (opt !== "Lainnya") setCustomAssetCategory("");
          } else {
            setIssueType(opt);
          }
        }}
        onClose={() => setDropdownTarget(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 14, paddingBottom: 36 },
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: RADII.xl,
    borderWidth: 1,
    backgroundColor: COLORS.navySoft,
    borderColor: COLORS.navyBorder,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { fontSize: 16, fontWeight: "800", color: COLORS.navyDark },
  heroSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  sectionHeaderRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepPill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  stepPillText: { fontSize: 11, fontWeight: "800", color: "#ffffff" },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: COLORS.textPrimary },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#3f3f46" },
  chipRow: { flexDirection: "row", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { fontSize: 12, fontWeight: "700", color: "#52525b" },
  chipTextActive: { color: "#ffffff" },
  dropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    borderRadius: RADII.md,
    paddingHorizontal: 13,
    height: 46,
  },
  dropdownLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  dropdownValue: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.navyDark,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 13,
    height: 46,
  },
  inputField: { flex: 1, fontSize: 13.5, color: COLORS.textPrimary },
  textArea: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 13.5,
    color: COLORS.textPrimary,
    minHeight: 105,
    textAlignVertical: "top",
  },
  tipBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.navySoft,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  tipText: { flex: 1, fontSize: 12, color: COLORS.navyDark, lineHeight: 17 },
  tipBold: { fontWeight: "800" },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.navy,
    borderRadius: RADII.lg,
    paddingVertical: 16,
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 4,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { color: "#ffffff", fontWeight: "800", fontSize: 15 },
});
