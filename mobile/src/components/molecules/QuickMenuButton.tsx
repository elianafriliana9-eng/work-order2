import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADII } from "@/theme/tokens";

interface QuickMenuButtonProps {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
  badgeCount?: number;
  disabled?: boolean;
  onPress: () => void;
}

export function QuickMenuButton({
  label,
  icon,
  iconColor,
  iconBg,
  badgeCount = 0,
  disabled = false,
  onPress,
}: QuickMenuButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.wrapper, disabled && { opacity: 0.48 }]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.75}
    >
      <View style={[styles.iconTile, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={22} color={iconColor} />
        {badgeCount > 0 && (
          <View style={styles.counter}>
            <Text style={styles.counterText}>
              {badgeCount > 9 ? "9+" : badgeCount}
            </Text>
          </View>
        )}
      </View>
      <Text style={styles.label} numberOfLines={2}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: "center",
    gap: 7,
  },
  iconTile: {
    width: 54,
    height: 54,
    borderRadius: RADII.lg,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  counter: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.danger,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: "#ffffff",
  },
  counterText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "800",
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
    lineHeight: 14,
  },
});
