import { StyleSheet, TouchableOpacity } from "react-native";
import { NavActiveIndicator } from "@/components/atoms/NavActiveIndicator";
import { NavIcon, type NavIconName } from "@/components/atoms/NavIcon";
import { NavLabel } from "@/components/atoms/NavLabel";

interface BottomNavItemProps {
  label: string;
  icon: NavIconName;
  activeIcon: NavIconName;
  focused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

export function BottomNavItem({
  label,
  icon,
  activeIcon,
  focused,
  onPress,
  onLongPress,
}: BottomNavItemProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.75}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.item}
    >
      <NavIcon name={icon} activeName={activeIcon} focused={focused} />
      <NavLabel label={label} focused={focused} />
      <NavActiveIndicator visible={focused} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
});
