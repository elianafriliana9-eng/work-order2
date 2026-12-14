import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { canRequestDesign } from "@/constants/domain";
import {
  ALLOWED_MIME_TYPES,
  BrandPickerModal,
  DesignStep1Basic,
  DesignStep2Visual,
  DesignStep3Meeting,
  DesignStep4Timeline,
  DesignStep5Review,
  STEP_TITLES,
  TOTAL_STEPS,
  countWords,
  fetchActiveBrandOutlets,
  normalizeMeetingDate,
  submitDesignOrder,
  type BrandOutletRow,
  type MeetingType,
  type PickedFile,
} from "@/modules/design-order";
import {
  addWorkingDays,
  formatYMD,
  getNextWorkingDay,
  useTicketHolidays,
} from "@/lib/workingDays";
import { useAuthStore } from "@/stores/authStore";
import { COLORS } from "@/theme/tokens";

export default function DesignOrderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();

  const [step, setStep] = useState(1);

  // Step 1: Basic
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("");
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [brandOutlets, setBrandOutlets] = useState<BrandOutletRow[]>([]);
  const [loadingOutlets, setLoadingOutlets] = useState(false);
  const [selectedOutlets, setSelectedOutlets] = useState<string[]>([]);

  // Step 2: Design Detail
  const [concept, setConcept] = useState("");
  const [primaryColor, setPrimaryColor] = useState("");
  const [secondaryColor, setSecondaryColor] = useState("");
  const [tertiaryColor, setTertiaryColor] = useState("");
  const [description, setDescription] = useState("");
  const [dimension, setDimension] = useState("");

  // Step 3: Meeting
  const [meetingType, setMeetingType] = useState<MeetingType>("Online");
  const [meetingDate, setMeetingDate] = useState("");

  // Step 4: Timeline & Urgency
  const [deadline, setDeadline] = useState("");
  const [urgentReason, setUrgentReason] = useState("");

  // Step 5: Attachments & SOP
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [confirmSOP, setConfirmSOP] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const handleDefaultDeadline = useCallback((defaultDate: string) => {
    setDeadline((prev) => prev || defaultDate);
  }, []);

  const { holidayDates, isUrgent, deadlineWarning, minDeadlineDate } =
    useTicketHolidays(deadline, handleDefaultDeadline);

  useEffect(() => {
    setSelectedOutlets([]);
    if (!brand) {
      setBrandOutlets([]);
      return;
    }

    let cancelled = false;
    setLoadingOutlets(true);
    fetchActiveBrandOutlets(brand).then((data) => {
      if (cancelled) return;
      setBrandOutlets(data);
      setLoadingOutlets(false);
    });

    return () => {
      cancelled = true;
    };
  }, [brand]);

  const toggleOutlet = (outletName: string) => {
    setSelectedOutlets((prev) =>
      prev.includes(outletName)
        ? prev.filter((o) => o !== outletName)
        : [...prev, outletName]
    );
  };

  const allOutletsSelected =
    brandOutlets.length > 0 && selectedOutlets.length === brandOutlets.length;

  const toggleAllOutlets = () => {
    setSelectedOutlets(
      allOutletsSelected ? [] : brandOutlets.map((o) => o.outlet_name)
    );
  };

  const meetingPresets = useMemo(() => {
    const today = new Date();
    const next1 = formatYMD(getNextWorkingDay(today, holidayDates));
    const next2 = formatYMD(addWorkingDays(today, 2, holidayDates));
    return [
      { label: `${next1} 10:00`, value: `${next1} 10:00` },
      { label: `${next1} 14:00`, value: `${next1} 14:00` },
      { label: `${next2} 10:00`, value: `${next2} 10:00` },
    ];
  }, [holidayDates]);

  const deadlinePresets = useMemo(() => {
    const today = new Date();
    return [
      {
        label: "+2 Hari Kerja (P1)",
        value: formatYMD(addWorkingDays(today, 2, holidayDates)),
      },
      {
        label: "+3 Hari Kerja (Reguler)",
        value: formatYMD(addWorkingDays(today, 3, holidayDates)),
      },
      {
        label: "+5 Hari Kerja",
        value: formatYMD(addWorkingDays(today, 5, holidayDates)),
      },
    ];
  }, [holidayDates]);

  if (!canRequestDesign(profile?.role)) {
    return (
      <View style={styles.blockedBox}>
        <Ionicons name="lock-closed" size={32} color="#71717a" />
        <Text style={styles.blockedTitle}>Akses Terbatas</Text>
        <Text style={styles.blockedSub}>
          Pengajuan Ticketing Design hanya tersedia untuk role Divisi /
          Manajemen, bukan user personal.
        </Text>
      </View>
    );
  }

  const wordCount = countWords(description);

  const validateCurrentStep = (): boolean => {
    if (step === 1) {
      if (title.trim().length < 5) {
        Alert.alert("Lengkapi Form", "Judul pekerjaan minimal 5 karakter.");
        return false;
      }
      if (!brand) {
        Alert.alert("Lengkapi Form", "Brand / Project harus dipilih.");
        return false;
      }
      return true;
    }

    if (step === 2) {
      if (concept.trim().length < 10) {
        Alert.alert("Lengkapi Form", "Konsep minimal 10 karakter.");
        return false;
      }
      if (!primaryColor.trim()) {
        Alert.alert("Lengkapi Form", "Warna primer harus diisi.");
        return false;
      }
      if (!secondaryColor.trim()) {
        Alert.alert("Lengkapi Form", "Warna sekunder harus diisi.");
        return false;
      }
      if (wordCount < 25) {
        Alert.alert(
          "Brief Terlalu Singkat",
          `Materi / Brief minimal 25 kata agar instruksi lebih jelas (saat ini ${wordCount} kata).`
        );
        return false;
      }
      return true;
    }

    if (step === 3) {
      if (!meetingDate.trim()) {
        Alert.alert("Lengkapi Form", "Jadwal meeting harus diisi.");
        return false;
      }
      if (!normalizeMeetingDate(meetingDate)) {
        Alert.alert(
          "Format Jadwal Salah",
          "Pilih tanggal & jam meeting melalui date picker atau tombol cepat."
        );
        return false;
      }
      return true;
    }

    if (step === 4) {
      if (!deadline.trim()) {
        Alert.alert("Lengkapi Form", "Target deadline harus diisi.");
        return false;
      }
      if (deadlineWarning) {
        Alert.alert("Deadline Tidak Valid", deadlineWarning);
        return false;
      }
      if (isUrgent && !urgentReason.trim()) {
        Alert.alert(
          "Alasan Urgent Diperlukan",
          "Karena deadline kurang dari 3 hari kerja (P1), isi alasan kenapa pekerjaan ini mendesak."
        );
        return false;
      }
      return true;
    }

    if (step === 5 && !confirmSOP) {
      Alert.alert(
        "Konfirmasi SOP",
        "Anda harus mencentang konfirmasi SOP sebelum mengirim tiket."
      );
      return false;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  };

  const handlePrev = () => setStep((s) => Math.max(s - 1, 1));

  const handlePickFiles = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ALLOWED_MIME_TYPES,
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (result.canceled || !result.assets?.length) return;
      const incoming: PickedFile[] = result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.name || `attachment-${Date.now()}`,
        mimeType: asset.mimeType || "application/octet-stream",
        size: asset.size || 0,
      }));
      setFiles((prev) => [...prev, ...incoming]);
    } catch (err: any) {
      Alert.alert(
        "Gagal Memilih File",
        err?.message || "Tidak dapat membuka pemilih file."
      );
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!user || !validateCurrentStep()) return;

    const normalizedMeeting = normalizeMeetingDate(meetingDate);
    if (!normalizedMeeting) {
      Alert.alert("Format Jadwal Salah", "Periksa kembali jadwal meeting.");
      return;
    }

    try {
      setSubmitting(true);
      await submitDesignOrder({
        userId: user.id,
        title,
        brand,
        selectedOutlets,
        description,
        deadline,
        isUrgent,
        urgentReason,
        dimension,
        meetingType,
        normalizedMeetingDate: normalizedMeeting,
        concept,
        primaryColor,
        secondaryColor,
        tertiaryColor,
        files,
      });

      Alert.alert(
        "Berhasil",
        "Tiket Design & Jadwal Meeting berhasil dibuat!",
        [{ text: "OK", onPress: () => router.replace("/(tabs)") }]
      );
    } catch (err: any) {
      Alert.alert("Gagal", err?.message || "Gagal mengirim Tiket Design");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Top Progress Header */}
      <View style={styles.headerCard}>
        <View style={styles.headerTopRow}>
          <View style={styles.modulePill}>
            <Text style={styles.modulePillText}>MODUL TICKETING DESIGN</Text>
          </View>
          <Text style={styles.stepCounter}>
            Langkah {step} / {TOTAL_STEPS}
          </Text>
        </View>
        <Text style={styles.headerTitle}>Buat Tiket Creative Design</Text>
        <Text style={styles.headerSub}>{STEP_TITLES[step - 1]}</Text>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(step / TOTAL_STEPS) * 100}%` },
            ]}
          />
        </View>
      </View>

      {/* Step Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 1 && (
          <DesignStep1Basic
            title={title}
            onChangeTitle={setTitle}
            brand={brand}
            onOpenBrandModal={() => setBrandModalOpen(true)}
            brandOutlets={brandOutlets}
            loadingOutlets={loadingOutlets}
            selectedOutlets={selectedOutlets}
            allOutletsSelected={allOutletsSelected}
            onToggleOutlet={toggleOutlet}
            onToggleAllOutlets={toggleAllOutlets}
          />
        )}

        {step === 2 && (
          <DesignStep2Visual
            concept={concept}
            onChangeConcept={setConcept}
            primaryColor={primaryColor}
            onChangePrimaryColor={setPrimaryColor}
            secondaryColor={secondaryColor}
            onChangeSecondaryColor={setSecondaryColor}
            tertiaryColor={tertiaryColor}
            onChangeTertiaryColor={setTertiaryColor}
            description={description}
            onChangeDescription={setDescription}
            wordCount={wordCount}
            dimension={dimension}
            onChangeDimension={setDimension}
          />
        )}

        {step === 3 && (
          <DesignStep3Meeting
            meetingType={meetingType}
            onChangeMeetingType={setMeetingType}
            meetingDate={meetingDate}
            onChangeMeetingDate={setMeetingDate}
            meetingPresets={meetingPresets}
          />
        )}

        {step === 4 && (
          <DesignStep4Timeline
            deadline={deadline}
            onChangeDeadline={setDeadline}
            minDeadlineDate={minDeadlineDate}
            deadlinePresets={deadlinePresets}
            deadlineWarning={deadlineWarning}
            isUrgent={isUrgent}
            urgentReason={urgentReason}
            onChangeUrgentReason={setUrgentReason}
          />
        )}

        {step === 5 && (
          <DesignStep5Review
            files={files}
            submitting={submitting}
            onPickFiles={handlePickFiles}
            onRemoveFile={handleRemoveFile}
            title={title}
            brand={brand}
            selectedOutlets={selectedOutlets}
            isUrgent={isUrgent}
            meetingType={meetingType}
            meetingDate={meetingDate}
            deadline={deadline}
            confirmSOP={confirmSOP}
            onToggleSOP={() => setConfirmSOP((v) => !v)}
          />
        )}
      </ScrollView>

      {/* Bottom Step Navigation */}
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 12) + 4 },
        ]}
      >
        {step > 1 ? (
          <TouchableOpacity
            style={styles.prevBtn}
            onPress={handlePrev}
            disabled={submitting}
          >
            <Ionicons name="arrow-back" size={16} color="#18181b" />
            <Text style={styles.prevBtnText}>Kembali</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 1 }} />
        )}

        {step < TOTAL_STEPS ? (
          <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
            <Text style={styles.nextBtnText}>Lanjut</Text>
            <Ionicons name="arrow-forward" size={16} color="#ffffff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.nextBtn,
              styles.submitBtn,
              submitting && { opacity: 0.7 },
            ]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Text style={styles.nextBtnText}>Kirim Tiket Design</Text>
                <Ionicons name="checkmark-circle" size={17} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      <BrandPickerModal
        visible={brandModalOpen}
        selectedBrand={brand}
        onSelect={setBrand}
        onClose={() => setBrandModalOpen(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f4f4f5" },
  blockedBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 10,
    backgroundColor: "#f4f4f5",
  },
  blockedTitle: { fontSize: 18, fontWeight: "800", color: "#18181b" },
  blockedSub: {
    fontSize: 13,
    color: "#71717a",
    textAlign: "center",
    lineHeight: 20,
  },
  headerCard: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  modulePill: {
    backgroundColor: COLORS.navySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  modulePillText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.navy,
    letterSpacing: 0.5,
  },
  stepCounter: { fontSize: 12, fontWeight: "700", color: "#71717a" },
  headerTitle: { fontSize: 18, fontWeight: "800", color: "#18181b" },
  headerSub: { fontSize: 12, color: "#71717a", marginTop: 2 },
  progressTrack: {
    height: 5,
    backgroundColor: "#e4e4e7",
    borderRadius: 99,
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.navy,
    borderRadius: 99,
  },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
  },
  prevBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#f4f4f5",
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  prevBtnText: { fontSize: 13.5, fontWeight: "700", color: "#18181b" },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: COLORS.navy,
  },
  submitBtn: { flex: 1 },
  nextBtnText: { fontSize: 14, fontWeight: "800", color: "#ffffff" },
});
