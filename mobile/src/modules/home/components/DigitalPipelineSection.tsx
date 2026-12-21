import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SectionHeader } from "@/components/atoms/SectionHeader";
import { COLORS, RADII } from "@/theme/tokens";
import { buildModuleQueues } from "../services/home.service";
import type {
  PipelineTask,
  QueuedPipelineTask,
  QueueModuleKey,
} from "../types/home.types";
import type { HomeCategoryFilter } from "./HomeHeader";

const QUEUE_MODULES: {
  key: QueueModuleKey;
  label: string;
  fullLabel: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    key: "Design",
    label: "Design",
    fullLabel: "Ticketing Design",
    icon: "color-palette-outline",
  },
  {
    key: "Programming",
    label: "Software Dev",
    fullLabel: "Software Development",
    icon: "code-slash-outline",
  },
  {
    key: "Asset",
    label: "Aset",
    fullLabel: "Manajemen Aset",
    icon: "hardware-chip-outline",
  },
];

const PAGE_SIZE = 5;

interface DigitalPipelineSectionProps {
  tasks: PipelineTask[];
  currentUserId?: string;
  search: string;
  filter: HomeCategoryFilter;
  onSeeAllTickets: () => void;
}

export function DigitalPipelineSection({
  tasks,
  currentUserId,
  search,
  filter,
  onSeeAllTickets,
}: DigitalPipelineSectionProps) {
  const { width: screenWidth } = useWindowDimensions();
  const [selectedModule, setSelectedModule] =
    useState<QueueModuleKey>("Design");
  const [currentPage, setCurrentPage] = useState(0);
  const hasAutoSelected = useRef(false);
  const pagerRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const moduleQueues = useMemo(() => buildModuleQueues(tasks), [tasks]);

  // Sync with top-level category filter when a specific category is picked
  useEffect(() => {
    if (filter !== "all") {
      setSelectedModule(filter);
    }
  }, [filter]);

  // Auto-select the first module that has the user's ticket (or first non-empty module) once data loads
  useEffect(() => {
    if (hasAutoSelected.current || filter !== "all" || tasks.length === 0) {
      return;
    }
    hasAutoSelected.current = true;

    if (currentUserId) {
      const moduleWithMine = QUEUE_MODULES.find((m) =>
        moduleQueues[m.key].some((t) => t.user_id === currentUserId)
      );
      if (moduleWithMine) {
        setSelectedModule(moduleWithMine.key);
        return;
      }
    }

    const firstNonEmpty = QUEUE_MODULES.find(
      (m) => moduleQueues[m.key].length > 0
    );
    if (firstNonEmpty) {
      setSelectedModule(firstNonEmpty.key);
    }
  }, [tasks, currentUserId, filter, moduleQueues]);

  const activeModuleMeta =
    QUEUE_MODULES.find((m) => m.key === selectedModule) || QUEUE_MODULES[0];
  const fullModuleQueue = moduleQueues[selectedModule];

  const myTicketsInModule = useMemo(() => {
    if (!currentUserId) return [];
    return fullModuleQueue.filter((t) => t.user_id === currentUserId);
  }, [fullModuleQueue, currentUserId]);

  const q = search.trim().toLowerCase();
  const filteredQueue = useMemo(() => {
    if (!q) return fullModuleQueue;
    return fullModuleQueue.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.brand || "").toLowerCase().includes(q)
    );
  }, [fullModuleQueue, q]);

  const pages = useMemo(() => {
    const chunks: QueuedPipelineTask[][] = [];
    for (let i = 0; i < filteredQueue.length; i += PAGE_SIZE) {
      chunks.push(filteredQueue.slice(i, i + PAGE_SIZE));
    }
    return chunks;
  }, [filteredQueue]);

  // Reset horizontal pager to page 0 when module or search changes
  useEffect(() => {
    setCurrentPage(0);
    pagerRef.current?.scrollTo({ x: 0, animated: false });
  }, [selectedModule, q]);

  const scrollToPage = (pageIndex: number) => {
    const clamped = Math.max(0, Math.min(pageIndex, pages.length - 1));
    setCurrentPage(clamped);
    pagerRef.current?.scrollTo({
      x: clamped * screenWidth,
      animated: true,
    });
  };

  const handleMomentumScrollEnd = (
    e: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextPage = Math.round(offsetX / screenWidth);
    if (nextPage !== currentPage && nextPage >= 0 && nextPage < pages.length) {
      setCurrentPage(nextPage);
    }
  };

  const handleJumpToMyTicket = () => {
    if (myTicketsInModule.length === 0) return;
    const firstMineId = myTicketsInModule[0].id;
    const idxInFiltered = filteredQueue.findIndex((t) => t.id === firstMineId);
    if (idxInFiltered >= 0) {
      scrollToPage(Math.floor(idxInFiltered / PAGE_SIZE));
    }
  };

  const pageStart = currentPage * PAGE_SIZE + 1;
  const pageEnd = Math.min(
    (currentPage + 1) * PAGE_SIZE,
    filteredQueue.length
  );

  return (
    <View>
      <SectionHeader
        title="Antrian Tim Digital"
        actionLabel="Tiket Saya"
        onActionPress={onSeeAllTickets}
      />

      {/* Module Classification Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}
      >
        {QUEUE_MODULES.map((mod) => {
          const active = selectedModule === mod.key;
          const count = moduleQueues[mod.key].length;
          const hasMine =
            Boolean(currentUserId) &&
            moduleQueues[mod.key].some((t) => t.user_id === currentUserId);

          return (
            <TouchableOpacity
              key={mod.key}
              onPress={() => setSelectedModule(mod.key)}
              style={[styles.tabPill, active && styles.tabPillActive]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={mod.icon}
                size={14}
                color={active ? "#ffffff" : COLORS.textSecondary}
              />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {mod.label}
              </Text>
              <View
                style={[styles.countBadge, active && styles.countBadgeActive]}
              >
                <Text
                  style={[
                    styles.countBadgeText,
                    active && styles.countBadgeTextActive,
                  ]}
                >
                  {count}
                </Text>
              </View>
              {hasMine && (
                <View
                  style={[styles.mineDot, active && styles.mineDotActive]}
                />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Current user's queue position banner for this module */}
      {myTicketsInModule.length > 0 && (
        <View style={styles.bannerWrap}>
          <TouchableOpacity
            style={styles.myPositionBanner}
            onPress={handleJumpToMyTicket}
            activeOpacity={0.8}
          >
            <View style={styles.myPositionIcon}>
              <Ionicons name="person" size={14} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.myPositionTitle}>
                {myTicketsInModule.length === 1
                  ? `Anda di antrian #${myTicketsInModule[0].queueNumber} dari ${fullModuleQueue.length} (${activeModuleMeta.label})`
                  : `${myTicketsInModule.length} tiket Anda di antrian ${activeModuleMeta.label}: ${myTicketsInModule
                      .map((t) => `#${t.queueNumber}`)
                      .join(", ")} dari ${fullModuleQueue.length}`}
              </Text>
              {myTicketsInModule.length === 1 && (
                <Text style={styles.myPositionSub} numberOfLines={1}>
                  {myTicketsInModule[0].title} · {myTicketsInModule[0].status}
                </Text>
              )}
            </View>
            {pages.length > 1 && (
              <Ionicons
                name="arrow-forward-circle-outline"
                size={18}
                color={COLORS.navy}
              />
            )}
          </TouchableOpacity>
        </View>
      )}

      {pages.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyCard}>
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color={COLORS.navy}
            />
            <Text style={styles.emptyText}>
              {q.length > 0
                ? `Tidak ada antrian ${activeModuleMeta.fullLabel} yang cocok dengan pencarian ini.`
                : `Antrian ${activeModuleMeta.fullLabel} sedang kosong.`}
            </Text>
          </View>
        </View>
      ) : (
        <>
          <ScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleMomentumScrollEnd}
            scrollEventThrottle={16}
            nestedScrollEnabled
          >
            {pages.map((pageTasks, pageIdx) => (
              <View
                key={`${selectedModule}-page-${pageIdx}`}
                style={[styles.page, { width: screenWidth }]}
              >
                {pageTasks.map((task) => {
                  const isUrgent = task.priority === "P1";
                  const isMine = Boolean(
                    currentUserId && task.user_id === currentUserId
                  );

                  return (
                    <View
                      key={task.id}
                      style={[styles.card, isMine && styles.cardMine]}
                    >
                      <View
                        style={[
                          styles.queueBadge,
                          isMine && styles.queueBadgeMine,
                          !isMine &&
                            task.queueNumber === 1 &&
                            styles.queueBadgeFirst,
                        ]}
                      >
                        <Text
                          style={[
                            styles.queueBadgeText,
                            !isMine &&
                              task.queueNumber === 1 &&
                              styles.queueBadgeTextFirst,
                            isMine && styles.queueBadgeTextMine,
                          ]}
                        >
                          #{task.queueNumber}
                        </Text>
                      </View>

                      <View style={styles.cardBody}>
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
                          <View style={styles.metaLeft}>
                            {isMine && (
                              <View style={styles.minePill}>
                                <Text style={styles.minePillText}>
                                  Tiket Anda
                                </Text>
                              </View>
                            )}
                            <Text style={styles.meta} numberOfLines={1}>
                              {task.brand || "-"}
                            </Text>
                          </View>
                          <Text style={styles.meta}>
                            {task.deadline || "-"}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </ScrollView>

          {pages.length > 1 && (
            <View style={styles.paginationRow}>
              <TouchableOpacity
                style={[
                  styles.pageNavBtn,
                  currentPage === 0 && styles.pageNavBtnDisabled,
                ]}
                onPress={() => scrollToPage(currentPage - 1)}
                disabled={currentPage === 0}
                activeOpacity={0.75}
                accessibilityLabel="Halaman sebelumnya"
              >
                <Ionicons
                  name="chevron-back"
                  size={16}
                  color={currentPage === 0 ? COLORS.textMuted : COLORS.navy}
                />
              </TouchableOpacity>

              <View style={styles.paginationCenter}>
                <View style={styles.dotsRow}>
                  {pages.map((_, idx) => {
                    const active = idx === currentPage;
                    return (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => scrollToPage(idx)}
                        hitSlop={6}
                        style={[styles.dot, active && styles.dotActive]}
                        accessibilityLabel={`Halaman ${idx + 1}`}
                      />
                    );
                  })}
                </View>
                <Text style={styles.pageCounter}>
                  {pageStart}–{pageEnd} dari {filteredQueue.length} · Geser
                  samping
                </Text>
              </View>

              <TouchableOpacity
                style={[
                  styles.pageNavBtn,
                  currentPage === pages.length - 1 && styles.pageNavBtnDisabled,
                ]}
                onPress={() => scrollToPage(currentPage + 1)}
                disabled={currentPage === pages.length - 1}
                activeOpacity={0.75}
                accessibilityLabel="Halaman berikutnya"
              >
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={
                    currentPage === pages.length - 1
                      ? COLORS.textMuted
                      : COLORS.navy
                  }
                />
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabRow: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  tabPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: "#ffffff",
  },
  countBadge: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeActive: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  countBadgeTextActive: {
    color: "#ffffff",
  },
  mineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.navy,
  },
  mineDotActive: {
    backgroundColor: "#93c5fd",
  },
  bannerWrap: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  myPositionBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.navySoft,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
  },
  myPositionIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  myPositionTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.navyDark,
  },
  myPositionSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    fontWeight: "500",
    marginTop: 1,
  },
  page: {
    paddingHorizontal: 16,
    gap: 10,
  },
  emptyWrap: {
    paddingHorizontal: 16,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardMine: {
    borderColor: COLORS.navy,
    backgroundColor: "#f8fafd",
  },
  queueBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  queueBadgeFirst: {
    backgroundColor: COLORS.navySoft,
  },
  queueBadgeMine: {
    backgroundColor: COLORS.navy,
  },
  queueBadgeText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.textSecondary,
  },
  queueBadgeTextFirst: {
    color: COLORS.navy,
  },
  queueBadgeTextMine: {
    color: "#ffffff",
  },
  cardBody: {
    flex: 1,
    gap: 5,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 13.5,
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
  metaLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  minePill: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  minePillText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#ffffff",
  },
  meta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  paginationRow: {
    marginTop: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  pageNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  pageNavBtnDisabled: {
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceMuted,
  },
  paginationCenter: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.navyBorder,
  },
  dotActive: {
    width: 18,
    backgroundColor: COLORS.navy,
  },
  pageCounter: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.textSecondary,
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
