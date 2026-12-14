import { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Badge, type BadgeTone } from "@/components/atoms/Badge";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";
import { COLORS, RADII } from "@/theme/tokens";

interface WorkOrderItem {
  id: string;
  title: string;
  brand: string;
  category: string;
  status: string;
  priority: string;
  deadline: string;
  created_at: string;
}

function getCategoryTone(category: string): BadgeTone {
  if (category === "Design") return "pink";
  if (category === "Programming") return "info";
  return "success";
}

export default function MyTicketsScreen() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [tickets, setTickets] = useState<WorkOrderItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const loadTickets = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const { data } = await supabase
        .from("work_orders")
        .select(
          "id, title, brand, category, status, priority, deadline, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      setTickets((data as WorkOrderItem[]) || []);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const filtered = tickets.filter(
    (t) => categoryFilter === "all" || t.category === categoryFilter
  );

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {[
          { id: "all", label: "Semua" },
          { id: "Design", label: "Design" },
          { id: "Asset", label: "Aset" },
          { id: "Programming", label: "Dev" },
        ].map((f) => (
          <TouchableOpacity
            key={f.id}
            onPress={() => setCategoryFilter(f.id)}
            style={[styles.chip, categoryFilter === f.id && styles.chipActive]}
          >
            <Text
              style={[
                styles.chipText,
                categoryFilter === f.id && styles.chipTextActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadTickets} />
        }
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Belum ada tiket aktif</Text>
            <Text style={styles.emptySub}>
              Tap tombol + Buat Tiket di tengah bawah untuk mengajukan permintaan baru.
            </Text>
            <TouchableOpacity
              style={styles.ctaBtn}
              onPress={() => router.push("/(tabs)/new-order")}
            >
              <Text style={styles.ctaText}>+ Buat Tiket Baru</Text>
            </TouchableOpacity>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Badge
                label={item.category}
                tone={getCategoryTone(item.category)}
              />
              <Badge label={item.status} tone="neutral" />
            </View>
            <Text style={styles.ticketTitle}>{item.title}</Text>
            <Text style={styles.meta}>
              {item.brand} • Prioritas {item.priority} • Target {item.deadline}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  filterRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: { fontSize: 12, fontWeight: "700", color: "#52525b" },
  chipTextActive: { color: "#ffffff" },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  ticketTitle: { fontSize: 15, fontWeight: "700", color: COLORS.textPrimary },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6 },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    marginTop: 24,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: COLORS.textPrimary },
  emptySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 16,
  },
  ctaBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  ctaText: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
});
