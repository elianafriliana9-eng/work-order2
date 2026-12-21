import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NavIconName } from "@/components/atoms/NavIcon";
import { BottomNavItem } from "@/components/molecules/BottomNavItem";
import { FloatingCreateButton } from "@/components/molecules/FloatingCreateButton";
import { COLORS } from "@/theme/tokens";

interface TabBarRoute {
  key: string;
  name: string;
  params?: object;
}

interface DigiCareBottomNavBarProps {
  state: {
    index: number;
    routes: TabBarRoute[];
  };
  emitter?: {
    emit: (event: any) => any;
  };
  navigateToTab?: (routeKey: string) => void;
  navigation?: {
    emit: (event: any) => any;
    navigate: (name: string, params?: object) => void;
  };
}

const TAB_CONFIG: Record<
  string,
  { label: string; icon: NavIconName; activeIcon: NavIconName }
> = {
  index: { label: "Home", icon: "home-outline", activeIcon: "home" },
  tickets: { label: "Tiket", icon: "ticket-outline", activeIcon: "ticket" },
  assets: { label: "Aset", icon: "grid-outline", activeIcon: "grid" },
  profile: { label: "Profil", icon: "person-outline", activeIcon: "person" },
};

/**
 * Option 6 – Elevated (Floating Style) Bottom Navigation Bar
 * Composed from Atomic Design primitives:
 *   - Atoms: NavIcon, NavLabel, NavActiveIndicator
 *   - Molecules: BottomNavItem, FloatingCreateButton
 */
export function DigiCareBottomNavBar({
  state,
  emitter,
  navigateToTab,
  navigation,
}: DigiCareBottomNavBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;

          const onPress = () => {
            const event = (emitter || navigation)?.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event?.defaultPrevented) {
              if (navigateToTab) {
                navigateToTab(route.key);
              } else {
                navigation?.navigate(route.name, route.params);
              }
            }
          };

          const onLongPress = () => {
            (emitter || navigation)?.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          if (route.name === "new-order") {
            return (
              <FloatingCreateButton
                key={route.key}
                focused={isFocused}
                onPress={onPress}
                onLongPress={onLongPress}
              />
            );
          }

          const meta = TAB_CONFIG[route.name] || {
            label: route.name,
            icon: "ellipse-outline" as NavIconName,
            activeIcon: "ellipse" as NavIconName,
          };

          return (
            <BottomNavItem
              key={route.key}
              label={meta.label}
              icon={meta.icon}
              activeIcon={meta.activeIcon}
              focused={isFocused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 14,
    paddingTop: 6,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    backgroundColor: COLORS.surface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
});
