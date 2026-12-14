import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { canRequestDesign, canRequestDevelopment } from "@/constants/domain";
import { useAuthStore } from "@/stores/authStore";
import { COLORS } from "@/theme/tokens";
import {
  DesignPortfolioCarousel,
  DigitalPipelineSection,
  HomeHeader,
  HomeHeroCard,
  MainModulesCarousel,
  fetchDesignPortfolio,
  fetchHomeSummary,
  fetchOngoingPipeline,
  type HomeCategoryFilter,
  type HomeSummary,
  type PipelineTask,
  type PortfolioItem,
} from "@/modules/home";

function getRoleLabel(role: string) {
  if (role === "management") return "Divisi / Manajemen";
  if (role === "head_it") return "Head of IT";
  if (role === "it_support") return "IT Support";
  if (role === "designer") return "Designer";
  if (role === "it_dev") return "IT Developer";
  return "Karyawan";
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();

  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<HomeCategoryFilter>("all");
  const [pipeline, setPipeline] = useState<PipelineTask[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [summary, setSummary] = useState<HomeSummary>({
    myActiveTickets: 0,
    pendingBastCount: 0,
  });

  const userName =
    profile?.full_name || user?.email?.split("@")[0] || "Pengguna";
  const userRole = profile?.role || "user";
  const allowDesign = canRequestDesign(userRole);
  const allowDev = canRequestDevelopment(userRole);

  const loadHomeData = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const [nextPipeline, nextPortfolio, nextSummary] = await Promise.all([
        fetchOngoingPipeline(),
        fetchDesignPortfolio(),
        fetchHomeSummary(user.id, user.email || ""),
      ]);
      setPipeline(nextPipeline);
      setPortfolio(nextPortfolio);
      setSummary(nextSummary);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  return (
    <View style={styles.root}>
      {/* Tinted top band sits behind header, search, and filter chips */}
      <View style={[styles.topBand, { height: insets.top + 196 }]} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadHomeData} />
        }
      >
        <HomeHeader
          userName={userName}
          roleLabel={getRoleLabel(userRole)}
          pendingBast={summary.pendingBastCount}
          search={search}
          onSearchChange={setSearch}
          filter={filter}
          onFilterChange={setFilter}
          onBellPress={() => router.push("/(tabs)/assets")}
        />

        <HomeHeroCard
          pendingBast={summary.pendingBastCount}
          activeTickets={summary.myActiveTickets}
          onSignBast={() => router.push("/(tabs)/assets")}
          onCreateTicket={() => router.push("/(tabs)/new-order")}
        />

        <MainModulesCarousel
          allowDesign={allowDesign}
          allowDev={allowDev}
          search={search}
          filter={filter}
          onSelectModule={(route) => router.push(route)}
          onSeeAll={() => router.push("/(tabs)/new-order")}
        />

        <DigitalPipelineSection
          tasks={pipeline}
          currentUserId={user?.id}
          search={search}
          filter={filter}
          onSeeAllTickets={() => router.push("/(tabs)/tickets")}
        />

        {filter === "all" || filter === "Design" ? (
          <DesignPortfolioCarousel items={portfolio} />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  topBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.navySoft,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: 24,
    paddingBottom: 36,
  },
});
