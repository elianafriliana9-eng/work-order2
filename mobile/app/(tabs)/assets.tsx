import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";

interface MobileAsset {
  id: string;
  asset_tag: string;
  name: string;
  brand: string;
  category: string;
  specs: string;
  condition: string;
  status: string;
  purchase_year: number;
  purchase_price_range: string;
  current_pic?: string | null;
}

interface MobileRepair {
  id: string;
  work_order_id?: string | null;
  ticket_number: string;
  asset_tag: string;
  asset_name: string;
  repair_category: "Hardware" | "Software";
  issue_title: string;
  status: string;
  resolution_notes?: string | null;
  sla_deadline: string | null;
  assigned_technician: string | null;
  feedback_rating?: number | null;
  feedback_comment?: string | null;
  feedback_submitted_at?: string | null;
  head_it_reported_at?: string | null;
}

const REPAIR_STEPS = [
  "Terbit",
  "Verifikasi",
  "Eksekusi",
  "Result",
  "Feedback",
] as const;

function getRepairStepIndex(status: string): number {
  switch (status) {
    case "Open":
      return 0;
    case "Verifikasi":
    case "Diagnosa":
      return 1;
    case "Eksekusi":
    case "Menunggu Part":
    case "Dalam Perbaikan":
    case "Testing / QC":
      return 2;
    case "Result":
      return 3;
    case "Selesai":
      return 4;
    default:
      return -1;
  }
}

interface MobilePendingBast {
  handoverId: string;
  signerId: string;
  signerRole: string;
  documentNumber: string;
  assetTag: string;
  assetName: string;
  reason: string;
  conditionAtTransfer: string;
}

export default function AssetsAndBastScreen() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [assets, setAssets] = useState<MobileAsset[]>([]);
  const [repairs, setRepairs] = useState<MobileRepair[]>([]);
  const [pendingBasts, setPendingBasts] = useState<MobilePendingBast[]>([]);
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Feedback Ticket modal state
  const [feedbackTarget, setFeedbackTarget] = useState<MobileRepair | null>(
    null
  );
  const [fbRating, setFbRating] = useState(5);
  const [fbConfirmed, setFbConfirmed] = useState(true);
  const [fbComment, setFbComment] = useState("");
  const [submittingFb, setSubmittingFb] = useState(false);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (a) =>
        (a.name || "").toLowerCase().includes(q) ||
        (a.current_pic || "").toLowerCase().includes(q) ||
        (a.asset_tag || "").toLowerCase().includes(q) ||
        (a.brand || "").toLowerCase().includes(q) ||
        (a.category || "").toLowerCase().includes(q)
    );
  }, [assets, search]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const userEmail = (user.email || "").toLowerCase();

      const [assetsRes, repairsRes, handoversRes] = await Promise.all([
        supabase
          .from("assets")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("asset_repairs")
          .select("*")
          .order("reported_at", { ascending: false }),
        supabase
          .from("asset_handovers")
          .select(
            "id, document_number, status, reason, condition_at_transfer, assets:asset_id(asset_tag, name), asset_handover_signers(id, signer_id, signer_email, signer_role, status)"
          )
          .in("status", ["pending_signatures", "partially_signed"])
          .order("created_at", { ascending: false }),
      ]);

      setAssets((assetsRes.data as MobileAsset[]) || []);
      setRepairs((repairsRes.data as MobileRepair[]) || []);

      const myPending: MobilePendingBast[] = [];
      for (const h of (handoversRes.data as any[]) || []) {
        const signers = Array.isArray(h.asset_handover_signers)
          ? h.asset_handover_signers
          : [];
        const mySigner = signers.find(
          (s: any) =>
            s.status === "pending" &&
            (s.signer_id === user.id ||
              (s.signer_email || "").toLowerCase() === userEmail)
        );
        if (mySigner) {
          myPending.push({
            handoverId: h.id,
            signerId: mySigner.id,
            signerRole: mySigner.signer_role,
            documentNumber: h.document_number,
            assetTag: h.assets?.asset_tag || "-",
            assetName: h.assets?.name || "Aset",
            reason: h.reason || "",
            conditionAtTransfer: h.condition_at_transfer || "Baik",
          });
        }
      }
      setPendingBasts(myPending);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSignBast = (item: MobilePendingBast) => {
    Alert.alert(
      "Konfirmasi Tanda Tangan BAST",
      `Saya menyetujui serah terima ${item.assetTag} (${item.assetName}) dengan kondisi "${item.conditionAtTransfer}" sesuai dokumen ${item.documentNumber}.`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Tanda Tangani",
          onPress: async () => {
            const { error } = await supabase.rpc("sign_bast_handover", {
              p_signer_id: item.signerId,
              p_action: "sign",
              p_decline_reason: null,
            });
            if (error) {
              Alert.alert("Gagal", error.message);
            } else {
              Alert.alert(
                "Berhasil",
                `BAST ${item.documentNumber} berhasil ditandatangani & tersinkron ke Web IT Support!`
              );
              loadAll();
            }
          },
        },
      ]
    );
  };

  const openFeedbackModal = (repair: MobileRepair) => {
    setFeedbackTarget(repair);
    setFbRating(5);
    setFbConfirmed(true);
    setFbComment("");
  };

  const handleSubmitFeedback = async () => {
    if (!feedbackTarget) return;
    setSubmittingFb(true);
    try {
      const { error } = await supabase.rpc("submit_repair_feedback", {
        p_repair_id: feedbackTarget.id,
        p_rating: fbRating,
        p_comment: fbComment.trim(),
        p_confirmed: fbConfirmed,
      });
      if (error) {
        Alert.alert("Gagal Mengirim Feedback", error.message);
        return;
      }
      setFeedbackTarget(null);
      Alert.alert(
        "Feedback Terkirim",
        fbConfirmed
          ? `Terima kasih! Tiket ${feedbackTarget.ticket_number} selesai & report otomatis telah dikirim ke Head IT.`
          : `Tiket ${feedbackTarget.ticket_number} dikembalikan ke tahap Eksekusi IT Support.`
      );
      loadAll();
    } finally {
      setSubmittingFb(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16, gap: 16 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadAll} />
      }
    >
      {/* 1. BAST Pending Signature (Synced directly from Web it_support!) */}
      {pendingBasts.length > 0 && (
        <View style={styles.bastSection}>
          <View style={styles.rowGap}>
            <Ionicons name="document-text-outline" size={18} color="#18181b" />
            <Text style={styles.bastTitle}>
              Menunggu Tanda Tangan BAST ({pendingBasts.length})
            </Text>
          </View>
          {pendingBasts.map((b) => (
            <View key={b.signerId} style={styles.bastCard}>
              <Text style={styles.mono}>{b.documentNumber}</Text>
              <Text style={styles.itemTitle}>
                [{b.assetTag}] {b.assetName}
              </Text>
              <Text style={styles.meta}>
                Peran: {b.signerRole} • Kondisi: {b.conditionAtTransfer}
              </Text>
              <TouchableOpacity
                style={styles.signBtn}
                onPress={() => handleSignBast(b)}
              >
                <Ionicons name="checkmark-circle" size={16} color="#fff" />
                <Text style={styles.signBtnText}>Tanda Tangani BAST</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* 2. Quick Action: Lapor Perbaikan Hardware / Software */}
      <TouchableOpacity
        style={styles.repairCta}
        onPress={() => router.push("/order/asset")}
      >
        <Ionicons name="build" size={18} color="#fff" />
        <Text style={styles.repairCtaText}>
          + Lapor Perbaikan Aset (Hardware / Software)
        </Text>
      </TouchableOpacity>

      {/* 3. Track Perbaikan & Target SLA dari Tim IT */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Track Perbaikan Saya ({repairs.length})
        </Text>
        {repairs.length === 0 ? (
          <Text style={styles.empty}>Belum ada tiket perbaikan aset.</Text>
        ) : (
          repairs.map((r) => {
            const stepIdx = getRepairStepIndex(r.status);
            const needsFeedback =
              r.status === "Result" && !r.feedback_submitted_at;

            return (
              <View
                key={r.id}
                style={[styles.card, needsFeedback && styles.cardHighlight]}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.mono}>{r.ticket_number}</Text>
                  <Text
                    style={[
                      styles.statusChip,
                      r.status === "Selesai" && styles.statusChipDone,
                      r.status === "Result" && styles.statusChipResult,
                    ]}
                  >
                    {r.status}
                  </Text>
                </View>
                <Text style={styles.itemTitle}>{r.issue_title}</Text>
                <Text style={styles.meta}>
                  {r.repair_category} • [{r.asset_tag}] {r.asset_name}
                </Text>

                {/* 5-Step Tracking Stepper */}
                {r.status !== "Dibatalkan" && (
                  <View style={styles.stepperRow}>
                    {REPAIR_STEPS.map((label, idx) => {
                      const done = stepIdx > idx || (stepIdx === 4 && idx === 4);
                      const active = stepIdx === idx && stepIdx < 4;
                      return (
                        <View key={label} style={styles.stepperCol}>
                          <View
                            style={[
                              styles.stepperBar,
                              done && styles.stepperBarDone,
                              active && styles.stepperBarActive,
                            ]}
                          />
                          <Text
                            style={[
                              styles.stepperLabel,
                              done && styles.stepperLabelDone,
                              active && styles.stepperLabelActive,
                            ]}
                            numberOfLines={1}
                          >
                            {label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}

                {Boolean(r.resolution_notes) && (
                  <Text style={styles.resultNote} numberOfLines={2}>
                    Result IT: {r.resolution_notes}
                  </Text>
                )}

                <Text style={styles.slaText}>
                  {r.feedback_rating
                    ? `Feedback ★ ${r.feedback_rating}/5 • Report otomatis ke Head IT`
                    : r.sla_deadline
                    ? `Target SLA IT: ${new Date(r.sla_deadline).toLocaleString(
                        "id-ID",
                        {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}`
                    : "Menunggu penentuan Target SLA oleh Tim IT"}
                </Text>

                {needsFeedback && (
                  <TouchableOpacity
                    style={styles.feedbackBtn}
                    onPress={() => openFeedbackModal(r)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="star" size={14} color="#ffffff" />
                    <Text style={styles.feedbackBtnText}>
                      Beri Feedback Ticket (Report ke Head IT)
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.chatBtn,
                    ["Selesai", "Dibatalkan"].includes(r.status) &&
                      styles.chatBtnClosed,
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: "/repair-chat/[id]",
                      params: {
                        id: r.work_order_id || r.id,
                        source: r.work_order_id ? "work_order" : "asset_repair",
                      },
                    })
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={
                      ["Selesai", "Dibatalkan"].includes(r.status)
                        ? "lock-closed-outline"
                        : "chatbubble-ellipses-outline"
                    }
                    size={15}
                    color={
                      ["Selesai", "Dibatalkan"].includes(r.status)
                        ? "#52525b"
                        : "#1A365D"
                    }
                  />
                  <Text
                    style={[
                      styles.chatBtnText,
                      ["Selesai", "Dibatalkan"].includes(r.status) &&
                        styles.chatBtnTextClosed,
                    ]}
                  >
                    {["Selesai", "Dibatalkan"].includes(r.status)
                      ? "Lihat Riwayat Chat (Closed)"
                      : "Chat IT Support"}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>

      {/* 4. Daftar Aset Saya */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Inventaris Aset Saya ({filteredAssets.length}
          {search.trim() ? ` / ${assets.length}` : ""})
        </Text>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color="#71717a" />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Cari nama aset, PIC, atau tag..."
            placeholderTextColor="#a1a1aa"
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch("")}
              hitSlop={8}
              accessibilityLabel="Hapus pencarian"
            >
              <Ionicons name="close-circle" size={16} color="#a1a1aa" />
            </TouchableOpacity>
          )}
        </View>

        {filteredAssets.length === 0 ? (
          <Text style={styles.empty}>
            {search.trim()
              ? `Tidak ada aset yang cocok dengan "${search}".`
              : "Belum ada perangkat yang terdaftar atas nama Anda."}
          </Text>
        ) : (
          filteredAssets.map((a) => (
            <View key={a.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.mono}>{a.asset_tag}</Text>
                <Text style={styles.statusChip}>{a.status}</Text>
              </View>
              <Text style={styles.itemTitle}>{a.name}</Text>
              <Text style={styles.meta}>
                {a.brand} • {a.category} • Kondisi: {a.condition}
              </Text>
              <Text style={styles.specs} numberOfLines={2}>
                {a.specs}
              </Text>
            </View>
          ))
        )}
      </View>
      {/* Feedback Ticket Modal */}
      <Modal
        visible={Boolean(feedbackTarget)}
        transparent
        animationType="slide"
        onRequestClose={() => setFeedbackTarget(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Feedback Ticket Perbaikan</Text>
              <TouchableOpacity
                onPress={() => setFeedbackTarget(null)}
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color="#52525b" />
              </TouchableOpacity>
            </View>

            {feedbackTarget && (
              <Text style={styles.meta}>
                {feedbackTarget.ticket_number} • [{feedbackTarget.asset_tag}]{" "}
                {feedbackTarget.asset_name}
              </Text>
            )}

            <Text style={styles.modalLabel}>Penilaian Layanan IT Support</Text>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => setFbRating(s)}
                  style={styles.starBtn}
                >
                  <Ionicons
                    name={s <= fbRating ? "star" : "star-outline"}
                    size={28}
                    color={s <= fbRating ? "#f59e0b" : "#d4d4d8"}
                  />
                </TouchableOpacity>
              ))}
              <Text style={styles.starScore}>{fbRating}/5</Text>
            </View>

            <Text style={styles.modalLabel}>Konfirmasi Kondisi Perangkat</Text>
            <View style={styles.confirmRow}>
              <TouchableOpacity
                style={[
                  styles.confirmOption,
                  fbConfirmed && styles.confirmOptionActive,
                ]}
                onPress={() => setFbConfirmed(true)}
              >
                <Text
                  style={[
                    styles.confirmOptionText,
                    fbConfirmed && styles.confirmOptionTextActive,
                  ]}
                >
                  Sudah Normal (Selesai)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmOption,
                  !fbConfirmed && styles.confirmOptionWarn,
                ]}
                onPress={() => setFbConfirmed(false)}
              >
                <Text
                  style={[
                    styles.confirmOptionText,
                    !fbConfirmed && styles.confirmOptionTextWarn,
                  ]}
                >
                  Belum Tuntas
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Catatan / Feedback (Opsional)</Text>
            <TextInput
              style={styles.modalInput}
              value={fbComment}
              onChangeText={setFbComment}
              placeholder="Tulis catatan hasil perbaikan..."
              placeholderTextColor="#a1a1aa"
              multiline
              numberOfLines={3}
            />

            <TouchableOpacity
              style={[
                styles.submitFbBtn,
                submittingFb && { opacity: 0.6 },
              ]}
              onPress={handleSubmitFeedback}
              disabled={submittingFb}
            >
              <Text style={styles.submitFbBtnText}>
                {submittingFb
                  ? "Mengirim..."
                  : fbConfirmed
                  ? "Kirim Feedback & Report ke Head IT"
                  : "Kembalikan ke Eksekusi IT"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f4f5" },
  bastSection: {
    backgroundColor: "#ffffff",
    borderColor: "#18181b",
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  bastTitle: { fontSize: 13, fontWeight: "800", color: "#18181b" },
  bastCard: {
    backgroundColor: "#f4f4f5",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  signBtn: {
    marginTop: 10,
    backgroundColor: "#18181b",
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  signBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  repairCta: {
    backgroundColor: "#18181b",
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  repairCtaText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  section: { gap: 10 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#3f3f46",
    textTransform: "uppercase",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#18181b",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  mono: { fontSize: 11, fontWeight: "800", color: "#18181b" },
  statusChip: {
    fontSize: 11,
    fontWeight: "700",
    backgroundColor: "#f4f4f5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    color: "#18181b",
  },
  itemTitle: { fontSize: 14, fontWeight: "700", color: "#18181b" },
  meta: { fontSize: 12, color: "#71717a", marginTop: 3 },
  specs: { fontSize: 11, color: "#52525b", marginTop: 6 },
  slaText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#27272a",
    marginTop: 6,
  },
  cardHighlight: {
    borderColor: "#7c3aed",
    borderWidth: 1.5,
  },
  statusChipDone: {
    backgroundColor: "#dcfce7",
    color: "#15803d",
  },
  statusChipResult: {
    backgroundColor: "#f3e8ff",
    color: "#7e22ce",
  },
  stepperRow: {
    flexDirection: "row",
    gap: 4,
    marginTop: 10,
    marginBottom: 4,
  },
  stepperCol: {
    flex: 1,
    gap: 3,
  },
  stepperBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "#e4e4e7",
  },
  stepperBarDone: {
    backgroundColor: "#10b981",
  },
  stepperBarActive: {
    backgroundColor: "#1A365D",
  },
  stepperLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: "#a1a1aa",
    textAlign: "center",
  },
  stepperLabelDone: {
    color: "#059669",
  },
  stepperLabelActive: {
    color: "#1A365D",
    fontWeight: "800",
  },
  resultNote: {
    fontSize: 11.5,
    color: "#15803d",
    backgroundColor: "#f0fdf4",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 6,
  },
  feedbackBtn: {
    marginTop: 10,
    backgroundColor: "#7c3aed",
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  feedbackBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 12.5,
  },
  chatBtn: {
    marginTop: 8,
    backgroundColor: "#EEF3F9",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  chatBtnClosed: {
    backgroundColor: "#f4f4f5",
    borderColor: "#e4e4e7",
  },
  chatBtnText: {
    color: "#1A365D",
    fontWeight: "700",
    fontSize: 12.5,
  },
  chatBtnTextClosed: {
    color: "#52525b",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#18181b",
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#3f3f46",
    marginTop: 4,
  },
  starsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  starBtn: {
    padding: 2,
  },
  starScore: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "800",
    color: "#18181b",
  },
  confirmRow: {
    flexDirection: "row",
    gap: 8,
  },
  confirmOption: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    alignItems: "center",
  },
  confirmOptionActive: {
    backgroundColor: "#ecfdf5",
    borderColor: "#10b981",
  },
  confirmOptionWarn: {
    backgroundColor: "#fffbeb",
    borderColor: "#f59e0b",
  },
  confirmOptionText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#71717a",
  },
  confirmOptionTextActive: {
    color: "#047857",
  },
  confirmOptionTextWarn: {
    color: "#b45309",
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    color: "#18181b",
    minHeight: 74,
    textAlignVertical: "top",
  },
  submitFbBtn: {
    marginTop: 6,
    backgroundColor: "#1A365D",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  submitFbBtnText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontWeight: "800",
  },
  empty: { fontSize: 13, color: "#71717a", fontStyle: "italic" },
});
