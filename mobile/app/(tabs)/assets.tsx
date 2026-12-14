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
}

interface MobileRepair {
  id: string;
  ticket_number: string;
  asset_tag: string;
  asset_name: string;
  repair_category: "Hardware" | "Software";
  issue_title: string;
  status: string;
  sla_deadline: string | null;
  assigned_technician: string | null;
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
  const [refreshing, setRefreshing] = useState(false);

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
          repairs.map((r) => (
            <View key={r.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.mono}>{r.ticket_number}</Text>
                <Text style={styles.statusChip}>{r.status}</Text>
              </View>
              <Text style={styles.itemTitle}>{r.issue_title}</Text>
              <Text style={styles.meta}>
                {r.repair_category} • [{r.asset_tag}] {r.asset_name}
              </Text>
              <Text style={styles.slaText}>
                {r.sla_deadline
                  ? `Target SLA IT: ${new Date(r.sla_deadline).toLocaleString(
                      "id-ID",
                      { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
                    )}`
                  : "Menunggu penentuan Target SLA oleh Tim IT"}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* 4. Daftar Aset Saya */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Inventaris Aset Saya ({assets.length})
        </Text>
        {assets.length === 0 ? (
          <Text style={styles.empty}>
            Belum ada perangkat yang terdaftar atas nama Anda.
          </Text>
        ) : (
          assets.map((a) => (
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
  empty: { fontSize: 13, color: "#71717a", fontStyle: "italic" },
});
