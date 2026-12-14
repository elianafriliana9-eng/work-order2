import { useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { MobileAsset } from "../types/assets-tab.types";

interface MyInventorySectionProps {
  assets: MobileAsset[];
}

export function MyInventorySection({ assets }: MyInventorySectionProps) {
  const [search, setSearch] = useState("");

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

  return (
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
  );
}

const styles = StyleSheet.create({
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
  searchInput: { flex: 1, fontSize: 13, color: "#18181b" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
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
  empty: { fontSize: 13, color: "#71717a", fontStyle: "italic" },
});
