import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { RADII } from "@/theme/tokens";

export type BadgeTone =
  | "neutral"
  | "primary"
  | "danger"
  | "warning"
  | "success"
  | "info"
  | "pink"
  | "violet";

const TONE_STYLES: Record<BadgeTone, { bg: string; fg: string; border?: string }> = {
  neutral: { bg: "#f4f4f5", fg: "#52525b", border: "#e4e4e7" },
  primary: { bg: "#1A365D", fg: "#ffffff" },
  // Only P1 urgent retains subtle semantic red
  danger: { bg: "#fef2f2", fg: "#b91c1c", border: "#fecaca" },
  warning: { bg: "#EEF3F9", fg: "#1A365D", border: "#CBD5E1" },
  success: { bg: "#EEF3F9", fg: "#1A365D", border: "#CBD5E1" },
  info: { bg: "#EEF3F9", fg: "#1A365D", border: "#CBD5E1" },
  pink: { bg: "#f4f4f5", fg: "#18181b", border: "#e4e4e7" },
  violet: { bg: "#EEF3F9", fg: "#1A365D", border: "#CBD5E1" },
};

interface BadgeProps {
  label: string;
  tone?: BadgeTone;
  style?: ViewStyle;
}

export function Badge({ label, tone = "neutral", style }: BadgeProps) {
  const palette = TONE_STYLES[tone];
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.bg,
          borderWidth: palette.border ? 1 : 0,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: palette.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: RADII.pill,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
});
