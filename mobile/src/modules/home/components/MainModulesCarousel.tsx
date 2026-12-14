import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SectionHeader } from "@/components/atoms/SectionHeader";
import { COLORS, RADII } from "@/theme/tokens";
import type { MainModuleCardData } from "../types/home.types";
import type { HomeCategoryFilter } from "./HomeHeader";

const SERVICES: (MainModuleCardData & { category: HomeCategoryFilter })[] = [
  {
    id: "design",
    category: "Design",
    title: "Ticketing Design",
    subtitle: "Banner, katalog, video display & aset visual brand",
    badge: "Divisi / Manajemen",
    icon: "color-palette-outline",
    bgColor: COLORS.navy,
    accentColor: "#dbeafe",
    route: "/order/design",
    requiresManagement: true,
  },
  {
    id: "asset",
    category: "Asset",
    title: "Manajemen Aset",
    subtitle: "Perbaikan hardware & software, pengadaan, BAST",
    badge: "Semua Karyawan",
    icon: "hardware-chip-outline",
    bgColor: COLORS.primary,
    accentColor: "#e4e4e7",
    route: "/order/asset",
  },
  {
    id: "software-dev",
    category: "Programming",
    title: "Software Development",
    subtitle: "Bug fix, fitur baru, maintenance & aplikasi internal",
    badge: "Divisi / Manajemen",
    icon: "code-slash-outline",
    bgColor: COLORS.navyDark,
    accentColor: "#dbeafe",
    route: "/order/software-dev",
    requiresManagement: true,
  },
];

interface MainModulesCarouselProps {
  allowDesign: boolean;
  allowDev: boolean;
  search: string;
  filter: HomeCategoryFilter;
  onSelectModule: (route: MainModuleCardData["route"]) => void;
  onSeeAll: () => void;
}

export function MainModulesCarousel({
  allowDesign,
  allowDev,
  search,
  filter,
  onSelectModule,
  onSeeAll,
}: MainModulesCarouselProps) {
  const isAllowed = (id: MainModuleCardData["id"]) => {
    if (id === "design") return allowDesign;
    if (id === "software-dev") return allowDev;
    return true;
  };

  const q = search.trim().toLowerCase();
  const visible = SERVICES.filter((s) => {
    if (filter !== "all" && s.category !== filter) return false;
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) || s.subtitle.toLowerCase().includes(q)
    );
  });

  if (visible.length === 0) return null;

  const handlePress = (mod: MainModuleCardData) => {
    if (mod.requiresManagement && !isAllowed(mod.id)) {
      Alert.alert(
        "Khusus Divisi / Manajemen",
        `Pengajuan ${mod.title} hanya dapat dibuat oleh akun Divisi / Manajemen, bukan user personal.`
      );
      return;
    }
    onSelectModule(mod.route);
  };

  return (
    <View>
      <SectionHeader
        title="Layanan Kami"
        actionLabel="Lihat Semua"
        onActionPress={onSeeAll}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {visible.map((mod) => {
          const locked = Boolean(mod.requiresManagement && !isAllowed(mod.id));
          return (
            <TouchableOpacity
              key={mod.id}
              style={styles.card}
              onPress={() => handlePress(mod)}
              activeOpacity={0.85}
            >
              <View
                style={[styles.cover, { backgroundColor: mod.bgColor }]}
              >
                <Ionicons name={mod.icon} size={40} color={mod.accentColor} />
                {locked && (
                  <View style={styles.lockPill}>
                    <Ionicons name="lock-closed" size={11} color="#ffffff" />
                    <Text style={styles.lockText}>Terkunci</Text>
                  </View>
                )}
              </View>

              <View style={styles.body}>
                <Text style={styles.title} numberOfLines={1}>
                  {mod.title}
                </Text>
                <Text style={styles.subtitle} numberOfLines={2}>
                  {mod.subtitle}
                </Text>
                <View style={styles.footer}>
                  <Text
                    style={[styles.audience, locked && styles.audienceLocked]}
                    numberOfLines={1}
                  >
                    {mod.badge}
                  </Text>
                  <View
                    style={[styles.goBtn, locked && styles.goBtnLocked]}
                  >
                    <Ionicons
                      name={locked ? "lock-closed-outline" : "add"}
                      size={16}
                      color={locked ? COLORS.textMuted : "#ffffff"}
                    />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    width: 200,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  cover: {
    height: 104,
    alignItems: "center",
    justifyContent: "center",
  },
  lockPill: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "rgba(9,9,11,0.45)",
  },
  lockText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#ffffff",
  },
  body: {
    padding: 12,
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    lineHeight: 16,
    minHeight: 32,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
    gap: 8,
  },
  audience: {
    flex: 1,
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.navy,
  },
  audienceLocked: {
    color: COLORS.textMuted,
  },
  goBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  goBtnLocked: {
    backgroundColor: COLORS.surfaceMuted,
  },
});
