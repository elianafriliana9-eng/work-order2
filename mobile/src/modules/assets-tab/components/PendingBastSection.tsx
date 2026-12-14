import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { MobilePendingBast } from "../types/assets-tab.types";

interface PendingBastSectionProps {
  items: MobilePendingBast[];
  onSign: (item: MobilePendingBast) => void;
}

export function PendingBastSection({ items, onSign }: PendingBastSectionProps) {
  if (items.length === 0) return null;

  return (
    <View style={styles.bastSection}>
      <View style={styles.rowGap}>
        <Ionicons name="document-text-outline" size={18} color="#18181b" />
        <Text style={styles.bastTitle}>
          Menunggu Tanda Tangan BAST ({items.length})
        </Text>
      </View>
      {items.map((b) => (
        <View key={b.signerId} style={styles.bastCard}>
          <Text style={styles.mono}>{b.documentNumber}</Text>
          <Text style={styles.itemTitle}>
            [{b.assetTag}] {b.assetName}
          </Text>
          <Text style={styles.meta}>
            Peran: {b.signerRole} • Kondisi: {b.conditionAtTransfer}
          </Text>
          <TouchableOpacity style={styles.signBtn} onPress={() => onSign(b)}>
            <Ionicons name="checkmark-circle" size={16} color="#fff" />
            <Text style={styles.signBtnText}>Tanda Tangani BAST</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bastSection: {
    backgroundColor: "#ffffff",
    borderColor: "#18181b",
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 6 },
  bastTitle: { fontSize: 13, fontWeight: "800", color: "#18181b" },
  bastCard: {
    backgroundColor: "#f4f4f5",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  mono: { fontSize: 11, fontWeight: "800", color: "#18181b" },
  itemTitle: { fontSize: 14, fontWeight: "700", color: "#18181b" },
  meta: { fontSize: 12, color: "#71717a", marginTop: 3 },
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
});
