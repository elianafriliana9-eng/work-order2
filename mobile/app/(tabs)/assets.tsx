import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  MyInventorySection,
  PendingBastSection,
  RepairFeedbackModal,
  RepairTrackingCard,
  fetchAssetsTabData,
  signBastHandover,
  submitMobileRepairFeedback,
  type MobileAsset,
  type MobilePendingBast,
  type MobileRepair,
} from "@/modules/assets-tab";
import { useAuthStore } from "@/stores/authStore";

export default function AssetsAndBastScreen() {
  const { user } = useAuthStore();
  const router = useRouter();

  const [assets, setAssets] = useState<MobileAsset[]>([]);
  const [repairs, setRepairs] = useState<MobileRepair[]>([]);
  const [pendingBasts, setPendingBasts] = useState<MobilePendingBast[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<MobileRepair | null>(
    null
  );
  const [submittingFb, setSubmittingFb] = useState(false);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const data = await fetchAssetsTabData(user.id, user.email || "");
      setAssets(data.assets);
      setRepairs(data.repairs);
      setPendingBasts(data.pendingBasts);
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
            const { error } = await signBastHandover(item.signerId);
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

  const handleSubmitFeedback = async (payload: {
    rating: number;
    comment: string;
    confirmed: boolean;
  }) => {
    if (!feedbackTarget) return;
    setSubmittingFb(true);
    try {
      const { error } = await submitMobileRepairFeedback({
        repairId: feedbackTarget.id,
        ...payload,
      });
      if (error) {
        Alert.alert("Gagal Mengirim Feedback", error.message);
        return;
      }
      setFeedbackTarget(null);
      Alert.alert(
        "Feedback Terkirim",
        payload.confirmed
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
      <PendingBastSection items={pendingBasts} onSign={handleSignBast} />

      <TouchableOpacity
        style={styles.repairCta}
        onPress={() => router.push("/order/asset")}
      >
        <Ionicons name="build" size={18} color="#fff" />
        <Text style={styles.repairCtaText}>
          + Lapor Perbaikan Aset (Hardware / Software)
        </Text>
      </TouchableOpacity>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Track Perbaikan Saya ({repairs.length})
        </Text>
        {repairs.length === 0 ? (
          <Text style={styles.empty}>Belum ada tiket perbaikan aset.</Text>
        ) : (
          repairs.map((r) => (
            <RepairTrackingCard
              key={r.id}
              repair={r}
              onOpenFeedback={setFeedbackTarget}
              onOpenChat={(item) =>
                router.push({
                  pathname: "/repair-chat/[id]",
                  params: {
                    id: item.work_order_id || item.id,
                    source: item.work_order_id ? "work_order" : "asset_repair",
                  },
                })
              }
            />
          ))
        )}
      </View>

      <MyInventorySection assets={assets} />

      <RepairFeedbackModal
        target={feedbackTarget}
        submitting={submittingFb}
        onClose={() => setFeedbackTarget(null)}
        onSubmit={handleSubmitFeedback}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f4f5" },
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
  empty: { fontSize: 13, color: "#71717a", fontStyle: "italic" },
});
