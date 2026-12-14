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
import { Ionicons } from "@expo/vector-icons";
import { Badge, type BadgeTone } from "@/components/atoms/Badge";
import { supabase } from "@/lib/supabase";
import { buildModuleQueues, fetchOngoingPipeline } from "@/modules/home";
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
  meeting_type?: string | null;
  meeting_date?: string | null;
  meeting_link?: string | null;
}

function resolveMeetingRoom(item: WorkOrderItem): string {
  if (item.meeting_link) {
    const cleaned = item.meeting_link.replace(/\/+$/, "");
    const lastSegment = cleaned.split("/").pop();
    if (lastSegment && lastSegment !== "meet") return lastSegment;
  }
  return `ticket-${item.id}`;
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
  const [queueMap, setQueueMap] = useState<
    Record<string, { position: number; total: number }>
  >({});
  const [refreshing, setRefreshing] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const loadTickets = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const [{ data }, pipeline] = await Promise.all([
        supabase
          .from("work_orders")
          .select(
            "id, title, brand, category, status, priority, deadline, created_at, meeting_type, meeting_date, meeting_link"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        fetchOngoingPipeline(),
      ]);

      const queues = buildModuleQueues(pipeline);
      const nextQueueMap: Record<string, { position: number; total: number }> =
        {};
      Object.values(queues).forEach((list) => {
        for (const item of list) {
          nextQueueMap[item.id] = {
            position: item.queueNumber,
            total: item.moduleTotal,
          };
        }
      });

      setQueueMap(nextQueueMap);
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
        renderItem={({ item }) => {
          const queueInfo = queueMap[item.id];
          const isAssetTicket = item.category === "Asset";
          const isClosed = ["Completed", "Rejected"].includes(item.status);
          const hasOnlineMeeting =
            !isAssetTicket && item.meeting_type === "Online" && !isClosed;
          return (
            <TouchableOpacity
              style={styles.card}
              activeOpacity={0.82}
              onPress={() =>
                router.push({
                  pathname: "/ticket/[id]",
                  params: { id: item.id },
                })
              }
            >
              <View style={styles.rowBetween}>
                <View style={styles.badgeGroup}>
                  <Badge
                    label={item.category}
                    tone={getCategoryTone(item.category)}
                  />
                  {queueInfo && (
                    <Badge
                      label={`Antrian #${queueInfo.position} dari ${queueInfo.total}`}
                      tone="info"
                    />
                  )}
                </View>
                <Badge label={item.status} tone="neutral" />
              </View>
              <View style={styles.titleRow}>
                <Text style={styles.ticketTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={COLORS.textMuted}
                />
              </View>
              <Text style={styles.meta}>
                {item.brand} • Prioritas {item.priority} • Target {item.deadline}
              </Text>
              {isAssetTicket ? (
                <TouchableOpacity
                  style={[styles.meetBtn, isClosed && styles.chatClosedBtn]}
                  onPress={() =>
                    router.push({
                      pathname: "/repair-chat/[id]",
                      params: {
                        id: item.id,
                        source: "work_order",
                      },
                    })
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={
                      isClosed
                        ? "lock-closed-outline"
                        : "chatbubble-ellipses-outline"
                    }
                    size={15}
                    color={isClosed ? "#52525b" : "#ffffff"}
                  />
                  <Text
                    style={[
                      styles.meetBtnText,
                      isClosed && styles.chatClosedBtnText,
                    ]}
                  >
                    {isClosed ? "Riwayat Chat (Closed)" : "Open Chat"}
                  </Text>
                </TouchableOpacity>
              ) : hasOnlineMeeting ? (
                <TouchableOpacity
                  style={styles.meetBtn}
                  onPress={() =>
                    router.push({
                      pathname: "/meeting/[room]",
                      params: {
                        room: resolveMeetingRoom(item),
                        title: item.title,
                      },
                    })
                  }
                  activeOpacity={0.8}
                >
                  <Ionicons name="videocam" size={15} color="#ffffff" />
                  <Text style={styles.meetBtnText}>
                    Join Online Meeting (LiveKit)
                  </Text>
                </TouchableOpacity>
              ) : null}
            </TouchableOpacity>
          );
        }}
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
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  badgeGroup: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    flex: 1,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  ticketTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6 },
  meetBtn: {
    marginTop: 10,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  meetBtnText: {
    color: "#ffffff",
    fontSize: 12.5,
    fontWeight: "700",
  },
  chatClosedBtn: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chatClosedBtnText: {
    color: "#52525b",
  },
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
