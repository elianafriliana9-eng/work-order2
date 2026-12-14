import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SectionHeader } from "@/components/atoms/SectionHeader";
import { COLORS, RADII } from "@/theme/tokens";
import type { PipelineTask } from "../types/home.types";
import type { HomeCategoryFilter } from "./HomeHeader";

interface DigitalPipelineSectionProps {
  tasks: PipelineTask[];
  search: string;
  filter: HomeCategoryFilter;
  onSeeAllTickets: () => void;
}

export function DigitalPipelineSection({
  tasks,
  search,
  filter,
  onSeeAllTickets,
}: DigitalPipelineSectionProps) {
  const q = search.trim().toLowerCase();
  const isFiltered = filter !== "all" || q.length > 0;
  const visibleTasks = tasks
    .filter((t) => {
      if (filter !== "all" && t.category !== filter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        (t.brand || "").toLowerCase().includes(q)
      );
    })
    .slice(0, 3);

  return (
    <View>
      <SectionHeader
        title="Antrian Tim Digital"
        actionLabel="Tiket Saya"
        onActionPress={onSeeAllTickets}
      />

      <View style={styles.list}>
        {visibleTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={COLORS.navy}
            />
            <Text style={styles.emptyText}>
              {isFiltered
                ? "Tidak ada antrian yang cocok dengan filter atau pencarian ini."
                : "Belum ada pekerjaan yang sedang dikerjakan tim. Tiket baru akan muncul di sini setelah diverifikasi."}
            </Text>
          </View>
        ) : (
          visibleTasks.map((task) => {
            const isUrgent = task.priority === "P1";
            return (
              <View key={task.id} style={styles.card}>
                <View style={styles.topRow}>
                  <Text style={styles.title} numberOfLines={1}>
                    {task.title}
                  </Text>
                  <View
                    style={[
                      styles.statusPill,
                      isUrgent && styles.statusPillUrgent,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        isUrgent && styles.statusTextUrgent,
                      ]}
                    >
                      {isUrgent ? "P1 • " : ""}
                      {task.status}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <Text style={styles.meta} numberOfLines={1}>
                    {task.category} • {task.brand}
                  </Text>
                  <Text style={styles.meta}>{task.deadline}</Text>
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 16,
    gap: 10,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  statusPill: {
    backgroundColor: COLORS.navySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  statusPillUrgent: {
    backgroundColor: "#fef2f2",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.navy,
    textTransform: "uppercase",
  },
  statusTextUrgent: {
    color: COLORS.danger,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  emptyText: {
    flex: 1,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
});
