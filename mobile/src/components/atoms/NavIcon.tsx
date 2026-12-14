import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

export type NavIconName = keyof typeof Ionicons.glyphMap;

interface NavIconProps {
  name: NavIconName;
  activeName: NavIconName;
  focused: boolean;
  size?: number;
}

export function NavIcon({
  name,
  activeName,
  focused,
  size = 21,
}: NavIconProps) {
  return (
    <Ionicons
      name={focused ? activeName : name}
      size={size}
      color={focused ? COLORS.navy : COLORS.textSecondary}
    />
  );
}
