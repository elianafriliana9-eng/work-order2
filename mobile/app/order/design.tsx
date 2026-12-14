import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BRAND_OPTIONS, canRequestDesign } from "@/constants/domain";
import { ColorPickerField } from "@/components/molecules/ColorPickerField";
import { DateTimeField } from "@/components/molecules/DateTimeField";
import { supabase } from "@/lib/supabase";
import {
  addWorkingDays,
  formatYMD,
  getNextWorkingDay,
  useTicketHolidays,
} from "@/lib/workingDays";
import { useAuthStore } from "@/stores/authStore";
import { COLORS } from "@/theme/tokens";

type MeetingType = "Online" | "Offline";

interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}

interface BrandOutletRow {
  id: string;
  outlet_name: string;
  location_detail: string | null;
}

const TOTAL_STEPS = 5;

const STEP_TITLES = [
  "Informasi Dasar",
  "Detail Brief Design",
  "Jadwal Meeting",
  "Timeline & Urgency",
  "Lampiran & Review",
] as const;

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/jpg",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

function normalizeMeetingDate(raw: string): string | null {
  const cleaned = raw.trim().replace(" ", "T");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export default function DesignOrderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();

  const [step, setStep] = useState(1);
  const [showExample, setShowExample] = useState(false);

  // Step 1: Basic
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState<string>("");
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState("");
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
    supabase
      .from("brand_outlets")
      .select("id, outlet_name, location_detail")
      .eq("brand_name", brand)
      .eq("is_active", true)
      .order("outlet_name", { ascending: true })
      .then(({ data }) => {
        if (cancelled) return;
        setBrandOutlets((data || []) as BrandOutletRow[]);
        setLoadingOutlets(false);
      });

    return () => {
      cancelled = true;
    };
  }, [brand]);

  const filteredBrands = useMemo(() => {
    const q = brandSearch.trim().toLowerCase();
    if (!q) return BRAND_OPTIONS;
    return BRAND_OPTIONS.filter((b) => b.toLowerCase().includes(q));
  }, [brandSearch]);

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
    if (allOutletsSelected) {
      setSelectedOutlets([]);
    } else {
      setSelectedOutlets(brandOutlets.map((o) => o.outlet_name));
    }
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

    if (step === 5) {
      if (!confirmSOP) {
        Alert.alert(
          "Konfirmasi SOP",
          "Anda harus mencentang konfirmasi SOP sebelum mengirim tiket."
        );
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  };

  const handlePrev = () => {
    setStep((s) => Math.max(s - 1, 1));
  };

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
    if (!user) return;
    if (!validateCurrentStep()) return;

    const normalizedMeeting = normalizeMeetingDate(meetingDate);
    if (!normalizedMeeting) {
      Alert.alert("Format Jadwal Salah", "Periksa kembali jadwal meeting.");
      return;
    }

    const meetingLink =
      meetingType === "Online"
        ? `/dashboard/meeting/${Math.random().toString(36).substring(7)}`
        : null;

    try {
      setSubmitting(true);

      const { data: woData, error: woError } = await supabase
        .from("work_orders")
        .insert([
          {
            user_id: user.id,
            title: title.trim(),
            brand,
            outlets: selectedOutlets,
            category: "Design",
            description: description.trim(),
            deadline: deadline.trim(),
            priority: isUrgent ? "P1" : "P2",
            urgent_reason: isUrgent ? urgentReason.trim() || null : null,
            status: "Open",
            platform: null,
            dimension: dimension.trim() || null,
            meeting_type: meetingType,
            meeting_date: `${normalizedMeeting}:00+07:00`,
            meeting_link: meetingLink,
            concept: concept.trim(),
            primary_color: primaryColor.trim(),
            secondary_color: secondaryColor.trim(),
            tertiary_color: tertiaryColor.trim() || null,
          },
        ])
        .select()
        .single();

      if (woError) throw woError;

      // Upload attachments to Supabase Storage (same bucket & table as Web)
      if (files.length > 0 && woData?.id) {
        for (const file of files) {
          try {
            const fileExt = file.name.split(".").pop() || "bin";
            const fileName = `${Math.random()}.${fileExt}`;
            const filePath = `${user.id}/${woData.id}/${fileName}`;

            const response = await fetch(file.uri);
            const arrayBuffer = await response.arrayBuffer();

            const { error: uploadError } = await supabase.storage
              .from("attachments")
              .upload(filePath, arrayBuffer, {
                contentType: file.mimeType,
                upsert: false,
              });

            if (uploadError) continue;

            const {
              data: { publicUrl },
            } = supabase.storage.from("attachments").getPublicUrl(filePath);

            await supabase.from("work_order_attachments").insert([
              {
                wo_id: woData.id,
                file_url: publicUrl,
                file_type: file.mimeType,
              },
            ]);
          } catch {
            // Continue uploading remaining files if one fails
          }
        }
      }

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
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="document-text-outline" size={20} color={COLORS.navy} />
              <Text style={styles.sectionTitle}>Informasi Dasar</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Judul Pekerjaan *</Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Revisi Banner Promo Akhir Tahun Website"
                placeholderTextColor="#a1a1aa"
                value={title}
                onChangeText={setTitle}
              />
              <Text style={styles.helperText}>Minimal 5 karakter.</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Brand / Project *</Text>
              <TouchableOpacity
                style={styles.dropdownTrigger}
                onPress={() => {
                  setBrandSearch("");
                  setBrandModalOpen(true);
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !brand && styles.dropdownPlaceholder,
                  ]}
                >
                  {brand || "Pilih Brand / Project"}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#71717a" />
              </TouchableOpacity>
            </View>

            {brand ? (
              <View style={styles.outletBox}>
                <View style={styles.outletHeader}>
                  <View style={styles.outletTitleRow}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={COLORS.navy}
                    />
                    <Text style={styles.outletTitle}>
                      Titik Outlet ({brand})
                    </Text>
                  </View>
                  {brandOutlets.length > 0 && (
                    <TouchableOpacity onPress={toggleAllOutlets}>
                      <Text style={styles.selectAllText}>
                        {allOutletsSelected ? "Hapus Semua" : "Pilih Semua"}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {loadingOutlets ? (
                  <View style={styles.outletLoadingRow}>
                    <ActivityIndicator size="small" color={COLORS.navy} />
                    <Text style={styles.outletEmptyText}>
                      Memuat titik outlet...
                    </Text>
                  </View>
                ) : brandOutlets.length === 0 ? (
                  <Text style={styles.outletEmptyText}>
                    Belum ada titik outlet terdaftar untuk brand {brand}. Admin
                    dapat menambahkannya di Web Admin (Master Outlet).
                  </Text>
                ) : (
                  <View style={styles.outletList}>
                    {brandOutlets.map((o) => {
                      const checked = selectedOutlets.includes(o.outlet_name);
                      return (
                        <TouchableOpacity
                          key={o.id}
                          style={[
                            styles.outletItem,
                            checked && styles.outletItemActive,
                          ]}
                          onPress={() => toggleOutlet(o.outlet_name)}
                          activeOpacity={0.75}
                        >
                          <Ionicons
                            name={checked ? "checkbox" : "square-outline"}
                            size={20}
                            color={checked ? COLORS.navy : "#71717a"}
                          />
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                styles.outletName,
                                checked && styles.outletNameActive,
                              ]}
                            >
                              {o.outlet_name}
                            </Text>
                            {o.location_detail ? (
                              <Text style={styles.outletDetail}>
                                {o.location_detail}
                              </Text>
                            ) : null}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}
          </View>
        )}

        {step === 2 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="color-palette-outline" size={20} color={COLORS.navy} />
              <Text style={styles.sectionTitle}>Detail Brief Design</Text>
            </View>

            {/* Collapsible Example Box (adapted from Web) */}
            <TouchableOpacity
              style={styles.exampleBox}
              onPress={() => setShowExample((v) => !v)}
              activeOpacity={0.8}
            >
              <View style={styles.exampleHeader}>
                <View style={styles.exampleTitleRow}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={16}
                    color={COLORS.navy}
                  />
                  <Text style={styles.exampleTitle}>
                    Contoh Pengisian Detail Design
                  </Text>
                </View>
                <Ionicons
                  name={showExample ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={COLORS.navy}
                />
              </View>
              {showExample && (
                <View style={styles.exampleBody}>
                  <Text style={styles.exampleItem}>
                    <Text style={styles.exampleStrong}>Konsep: </Text>
                    Desain minimalis elegan dengan nuansa premium untuk banner
                    promo akhir tahun. Menggabungkan elemen garis tipis dan
                    tipografi modern.
                  </Text>
                  <Text style={styles.exampleItem}>
                    <Text style={styles.exampleStrong}>Warna Primer: </Text>
                    #1A365D (Biru Navy) — sebagai warna dominan background
                  </Text>
                  <Text style={styles.exampleItem}>
                    <Text style={styles.exampleStrong}>Warna Sekunder: </Text>
                    #FFD700 (Emas) — untuk aksen dan highlight
                  </Text>
                  <Text style={styles.exampleItem}>
                    <Text style={styles.exampleStrong}>Brief / Materi: </Text>
                    Pembuatan Video display untuk pricelist, orientasi portrait
                    left, warna dominan terlampir dengan daftar produk A =
                    150.000, produk B = 200.000, setiap slide berdurasi 5-7
                    detik, slide pertama logo dan ucapan welcome.
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.field}>
              <Text style={styles.label}>Konsep *</Text>
              <TextInput
                style={[styles.input, styles.multiline]}
                multiline
                placeholder="Jelaskan konsep desain yang diinginkan. Contoh: Desain minimalis elegan dengan nuansa premium..."
                placeholderTextColor="#a1a1aa"
                value={concept}
                onChangeText={setConcept}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Warna Primer *</Text>
              <ColorPickerField
                value={primaryColor}
                onChange={setPrimaryColor}
                placeholder="#1A365D atau Biru Navy"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Warna Sekunder *</Text>
              <ColorPickerField
                value={secondaryColor}
                onChange={setSecondaryColor}
                placeholder="#FFD700 atau Emas"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Warna Tersier <Text style={styles.optional}>(Opsional)</Text>
              </Text>
              <ColorPickerField
                value={tertiaryColor}
                onChange={setTertiaryColor}
                placeholder="#FFFFFF atau Bebas"
              />
            </View>

            <View style={styles.field}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Brief / Materi *</Text>
                <Text
                  style={[
                    styles.wordCount,
                    wordCount >= 25
                      ? styles.wordCountValid
                      : styles.wordCountInvalid,
                  ]}
                >
                  {wordCount} / 25 kata
                </Text>
              </View>
              <TextInput
                style={[styles.input, styles.multilineLg]}
                multiline
                placeholder="Jelaskan secara detail materi/brief yang perlu dikerjakan. Sertakan informasi platform, dimensi, dan elemen-elemen yang harus ada..."
                placeholderTextColor="#a1a1aa"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Dimensi / Ukuran <Text style={styles.optional}>(Opsional)</Text>
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Contoh: 1080x1080px (Instagram)"
                placeholderTextColor="#a1a1aa"
                value={dimension}
                onChangeText={setDimension}
              />
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="people-outline" size={20} color={COLORS.navy} />
              <Text style={styles.sectionTitle}>
                Jadwal Face-to-Face Meeting
              </Text>
            </View>
            <Text style={styles.stepDesc}>
              Pilih jadwal untuk mendiskusikan brief secara langsung dengan tim
              Design.
            </Text>

            <View style={styles.meetingGrid}>
              {(
                [
                  {
                    id: "Online" as const,
                    icon: "videocam-outline" as const,
                    label: "Online Meeting",
                    sub: "VIA LIVEKIT (INTERNAL)",
                  },
                  {
                    id: "Offline" as const,
                    icon: "location-outline" as const,
                    label: "Offline / In-Person",
                    sub: "DI KANTOR IT",
                  },
                ] as const
              ).map((item) => {
                const active = meetingType === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setMeetingType(item.id)}
                    style={[
                      styles.meetingCard,
                      active && styles.meetingCardActive,
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={26}
                      color={active ? "#18181b" : "#71717a"}
                    />
                    <Text
                      style={[
                        styles.meetingLabel,
                        active && styles.meetingLabelActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text style={styles.meetingSub}>{item.sub}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Tanggal & Waktu Meeting *</Text>
              <DateTimeField
                mode="datetime"
                value={meetingDate}
                onChange={setMeetingDate}
                placeholder="Pilih tanggal & jam meeting"
                minimumDate={new Date()}
              />
              <View style={styles.presetRow}>
                {meetingPresets.map((p) => (
                  <TouchableOpacity
                    key={p.value}
                    onPress={() => setMeetingDate(p.value)}
                    style={[
                      styles.presetChip,
                      meetingDate === p.value && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        meetingDate === p.value && styles.presetChipTextActive,
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {meetingType === "Online" && (
              <View style={styles.infoBanner}>
                <Ionicons name="videocam" size={18} color={COLORS.navy} />
                <Text style={styles.infoBannerText}>
                  Room video call internal (LiveKit) akan otomatis dibuat untuk
                  tiket ini.
                </Text>
              </View>
            )}
          </View>
        )}

        {step === 4 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="calendar-outline" size={20} color={COLORS.navy} />
              <Text style={styles.sectionTitle}>Timeline & Urgency</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Target Deadline *</Text>
              <DateTimeField
                mode="date"
                value={deadline}
                onChange={setDeadline}
                placeholder="Pilih tanggal deadline"
                minimumDate={new Date(`${minDeadlineDate}T00:00:00`)}
              />

              <View style={styles.presetRow}>
                {deadlinePresets.map((p) => (
                  <TouchableOpacity
                    key={p.label}
                    onPress={() => setDeadline(p.value)}
                    style={[
                      styles.presetChip,
                      deadline === p.value && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        deadline === p.value && styles.presetChipTextActive,
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {deadlineWarning ? (
                <View style={styles.warningBanner}>
                  <Ionicons name="alert-circle" size={18} color="#dc2626" />
                  <Text style={styles.warningText}>{deadlineWarning}</Text>
                </View>
              ) : (
                <Text style={styles.helperText}>
                  Perhitungan SLA berdasarkan hari kerja (Senin–Jumat, tidak
                  termasuk hari libur nasional). Minimal P1: {minDeadlineDate}.
                </Text>
              )}

              {isUrgent && !deadlineWarning && (
                <View style={styles.urgentBox}>
                  <Text style={styles.urgentTitle}>
                    Alasan Urgent (Prioritas P1) *
                  </Text>
                  <TextInput
                    style={[styles.input, styles.multiline]}
                    multiline
                    placeholder="Kenapa deadline ini mendesak?"
                    placeholderTextColor="#a1a1aa"
                    value={urgentReason}
                    onChangeText={setUrgentReason}
                  />
                </View>
              )}
            </View>
          </View>
        )}

        {step === 5 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Ionicons name="cloud-upload-outline" size={20} color={COLORS.navy} />
              <Text style={styles.sectionTitle}>Lampiran & Review</Text>
            </View>

            {/* Upload Dropzone */}
            <TouchableOpacity
              style={styles.uploadZone}
              onPress={handlePickFiles}
              disabled={submitting}
              activeOpacity={0.75}
            >
              <Ionicons
                name="cloud-upload-outline"
                size={32}
                color="#71717a"
              />
              <Text style={styles.uploadTitle}>Upload Referensi</Text>
              <Text style={styles.uploadSub}>
                Gunakan file gambar (JPG/PNG), PDF, atau Word (Opsional).
              </Text>
            </TouchableOpacity>

            {files.length > 0 && (
              <View style={styles.fileList}>
                <Text style={styles.fileCountText}>
                  {files.length} file terpilih
                </Text>
                {files.map((file, idx) => (
                  <View key={`${file.name}-${idx}`} style={styles.fileRow}>
                    <View style={styles.fileInfo}>
                      <Ionicons
                        name="document-attach-outline"
                        size={18}
                        color="#18181b"
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.fileName} numberOfLines={1}>
                          {file.name}
                        </Text>
                        <Text style={styles.fileSize}>
                          {(file.size / 1024).toFixed(1)} KB
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleRemoveFile(idx)}
                      style={styles.removeBtn}
                    >
                      <Text style={styles.removeBtnText}>Hapus</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Ticket Summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryHeading}>Ringkasan Tiket</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Judul</Text>
                <Text style={styles.summaryVal} numberOfLines={2}>
                  {title.trim()}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Brand</Text>
                <Text style={styles.summaryVal}>{brand}</Text>
              </View>
              {selectedOutlets.length > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryKey}>Titik Outlet</Text>
                  <Text style={styles.summaryVal} numberOfLines={3}>
                    {selectedOutlets.join(", ")}
                  </Text>
                </View>
              )}
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Prioritas</Text>
                <Text
                  style={[
                    styles.summaryVal,
                    { color: isUrgent ? "#dc2626" : "#18181b" },
                  ]}
                >
                  {isUrgent ? "P1 (Urgent)" : "P2 (Reguler)"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Meeting</Text>
                <Text style={styles.summaryVal}>
                  {meetingType} • {meetingDate}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Deadline</Text>
                <Text style={styles.summaryVal}>{deadline}</Text>
              </View>
            </View>

            {/* SOP Confirmation Checkbox */}
            <TouchableOpacity
              style={styles.sopBox}
              onPress={() => setConfirmSOP((v) => !v)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={confirmSOP ? "checkbox" : "square-outline"}
                size={22}
                color={confirmSOP ? "#18181b" : "#71717a"}
              />
              <Text style={styles.sopText}>
                Saya mengonfirmasi bahwa pengerjaan dimulai setelah verifikasi
                Admin.
              </Text>
            </TouchableOpacity>
          </View>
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
      {/* Brand Dropdown Modal */}
      <Modal
        visible={brandModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBrandModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setBrandModalOpen(false)}
        >
          <Pressable
            style={styles.modalSheet}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Brand / Project</Text>
              <TouchableOpacity
                onPress={() => setBrandModalOpen(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color="#71717a" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchWrap}>
              <Ionicons name="search" size={16} color="#a1a1aa" />
              <TextInput
                style={styles.searchInput}
                placeholder="Cari brand..."
                placeholderTextColor="#a1a1aa"
                value={brandSearch}
                onChangeText={setBrandSearch}
              />
            </View>

            <ScrollView
              style={styles.brandList}
              keyboardShouldPersistTaps="handled"
            >
              {filteredBrands.map((b) => {
                const active = brand === b;
                return (
                  <TouchableOpacity
                    key={b}
                    style={[
                      styles.brandOptionRow,
                      active && styles.brandOptionRowActive,
                    ]}
                    onPress={() => {
                      setBrand(b);
                      setBrandModalOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.brandOptionText,
                        active && styles.brandOptionTextActive,
                      ]}
                    >
                      {b}
                    </Text>
                    {active && (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={COLORS.navy}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f4f4f5" },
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
  stepCounter: {
    fontSize: 12,
    fontWeight: "700",
    color: "#71717a",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#18181b",
  },
  headerSub: {
    fontSize: 12,
    color: "#71717a",
    marginTop: 2,
  },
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
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  section: {
    gap: 16,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#18181b",
  },
  stepDesc: {
    fontSize: 13,
    color: "#71717a",
    marginTop: -8,
    lineHeight: 19,
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#27272a",
  },
  optional: {
    fontWeight: "400",
    color: "#a1a1aa",
  },
  helperText: {
    fontSize: 11.5,
    color: "#71717a",
    lineHeight: 17,
  },
  wordCount: {
    fontSize: 11.5,
    fontWeight: "700",
  },
  wordCountValid: {
    color: "#16a34a",
  },
  wordCountInvalid: {
    color: "#dc2626",
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: "#18181b",
  },
  multiline: {
    minHeight: 82,
    textAlignVertical: "top",
  },
  multilineLg: {
    minHeight: 120,
    textAlignVertical: "top",
  },
  dropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  dropdownText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#18181b",
  },
  dropdownPlaceholder: {
    fontWeight: "400",
    color: "#a1a1aa",
  },
  outletBox: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  outletHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  outletTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  outletTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#18181b",
  },
  selectAllText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.navy,
  },
  outletLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  outletEmptyText: {
    fontSize: 12,
    color: "#71717a",
    lineHeight: 18,
  },
  outletList: {
    gap: 8,
  },
  outletItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    backgroundColor: "#fafafa",
  },
  outletItemActive: {
    borderColor: COLORS.navy,
    backgroundColor: COLORS.navySoft,
  },
  outletName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#27272a",
  },
  outletNameActive: {
    color: COLORS.navyDark,
  },
  outletDetail: {
    fontSize: 11,
    color: "#71717a",
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(9, 9, 11, 0.55)",
    justifyContent: "center",
    padding: 20,
  },
  modalSheet: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 16,
    maxHeight: "75%",
    gap: 12,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#18181b",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f4f4f5",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#18181b",
  },
  brandList: {
    maxHeight: 340,
  },
  brandOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  brandOptionRowActive: {
    backgroundColor: COLORS.navySoft,
  },
  brandOptionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#27272a",
  },
  brandOptionTextActive: {
    color: COLORS.navy,
    fontWeight: "800",
  },
  exampleBox: {
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    borderRadius: 14,
    padding: 12,
  },
  exampleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  exampleTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  exampleTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.navy,
  },
  exampleBody: {
    marginTop: 10,
    gap: 6,
  },
  exampleItem: {
    fontSize: 11.5,
    color: "#334155",
    lineHeight: 17,
  },
  exampleStrong: {
    fontWeight: "800",
    color: COLORS.navyDark,
  },
  meetingGrid: {
    flexDirection: "row",
    gap: 12,
  },
  meetingCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#e4e4e7",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 6,
  },
  meetingCardActive: {
    borderColor: "#18181b",
    backgroundColor: "#fafafa",
  },
  meetingLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#52525b",
    textAlign: "center",
  },
  meetingLabelActive: {
    color: "#18181b",
  },
  meetingSub: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#71717a",
    letterSpacing: 0.4,
    textAlign: "center",
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d4d4d8",
  },
  presetChipActive: {
    backgroundColor: "#18181b",
    borderColor: "#18181b",
  },
  presetChipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#3f3f46",
  },
  presetChipTextActive: {
    color: "#ffffff",
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    borderRadius: 12,
    padding: 12,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.navy,
    lineHeight: 17,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 12,
    padding: 12,
    marginTop: 6,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#dc2626",
    lineHeight: 17,
  },
  urgentBox: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 14,
    padding: 12,
    marginTop: 8,
    gap: 8,
  },
  urgentTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#dc2626",
  },
  uploadZone: {
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#d4d4d8",
    borderRadius: 18,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 6,
  },
  uploadTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#18181b",
  },
  uploadSub: {
    fontSize: 12,
    color: "#71717a",
    textAlign: "center",
  },
  fileList: {
    gap: 8,
  },
  fileCountText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#16a34a",
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  fileInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  fileName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#18181b",
  },
  fileSize: {
    fontSize: 11,
    color: "#71717a",
  },
  removeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#fef2f2",
  },
  removeBtnText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#dc2626",
  },
  summaryCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  summaryHeading: {
    fontSize: 13,
    fontWeight: "800",
    color: "#18181b",
    marginBottom: 2,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  summaryKey: {
    fontSize: 12,
    color: "#71717a",
    fontWeight: "600",
  },
  summaryVal: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#18181b",
    textAlign: "right",
  },
  sopBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 14,
    padding: 14,
  },
  sopText: {
    flex: 1,
    fontSize: 12.5,
    color: "#52525b",
    lineHeight: 18,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    gap: 12,
  },
  prevBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d4d4d8",
    backgroundColor: "#ffffff",
  },
  prevBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#18181b",
  },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: "#18181b",
    minWidth: 130,
  },
  submitBtn: {
    backgroundColor: COLORS.navy,
    flex: 1,
  },
  nextBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#ffffff",
  },
  blockedBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#f4f4f5",
    gap: 8,
  },
  blockedTitle: { fontSize: 18, fontWeight: "800", color: "#18181b" },
  blockedSub: {
    fontSize: 13,
    color: "#71717a",
    textAlign: "center",
    lineHeight: 19,
  },
});
