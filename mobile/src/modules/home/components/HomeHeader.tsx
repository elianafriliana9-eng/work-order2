import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADII } from "@/theme/tokens";

export type HomeCategoryFilter = "all" | "Design" | "Programming" | "Asset";

const FILTERS: {
  id: HomeCategoryFilter;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: "all", label: "Semua", icon: "apps-outline" },
  { id: "Design", label: "Design", icon: "color-palette-outline" },
  { id: "Programming", label: "Software Dev", icon: "code-slash-outline" },
  { id: "Asset", label: "Aset", icon: "hardware-chip-outline" },
];

interface HomeHeaderProps {
  userName: string;
  roleLabel: string;
  pendingBast: number;
  search: string;
  onSearchChange: (value: string) => void;
  filter: HomeCategoryFilter;
  onFilterChange: (value: HomeCategoryFilter) => void;
  onBellPress: () => void;
}

export function HomeHeader({
  userName,
  roleLabel,
  pendingBast,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  onBellPress,
}: HomeHeaderProps) {
  const firstName = userName.trim().split(/\s+/)[0] || "Pengguna";

  return (
    <View style={styles.wrapper}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.appName}>DigiCare</Text>
          <Text style={styles.hello} numberOfLines={1}>
            Halo, {firstName} · {roleLabel}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.bellBtn}
          onPress={onBellPress}
          activeOpacity={0.75}
          accessibilityLabel={
            pendingBast > 0
              ? `${pendingBast} BAST menunggu tanda tangan`
              : "Aset & BAST"
          }
        >
          <Ionicons
            name="notifications-outline"
            size={21}
            color={COLORS.textPrimary}
          />
          {pendingBast > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>
                {pendingBast > 9 ? "9+" : pendingBast}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={onSearchChange}
          placeholder="Cari layanan atau tiket antrian..."
          placeholderTextColor={COLORS.textMuted}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange("")}
            hitSlop={8}
            accessibilityLabel="Hapus pencarian"
          >
            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              onPress={() => onFilterChange(f.id)}
              style={[styles.chip, active && styles.chipActive]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={f.icon}
                size={15}
                color={active ? "#ffffff" : COLORS.textSecondary}
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 14,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 12,
  },
  appName: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.navy,
    letterSpacing: -0.6,
  },
  hello: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    fontWeight: "600",
    marginTop: 1,
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  bellBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: COLORS.danger,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.navySoft,
  },
  bellBadgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#ffffff",
  },
  searchBar: {
    marginHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    paddingHorizontal: 14,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  chipRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
  },
  chipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: "#ffffff",
  },
});
