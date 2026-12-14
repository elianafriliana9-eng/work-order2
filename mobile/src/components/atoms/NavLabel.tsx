import { StyleSheet, Text } from "react-native";
import { COLORS } from "@/theme/tokens";

interface NavLabelProps {
  label: string;
  focused: boolean;
}

export function NavLabel({ label, focused }: NavLabelProps) {
  return (
    <Text
      style={[styles.label, focused ? styles.labelActive : styles.labelIdle]}
      numberOfLines={1}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 10.5,
    marginTop: 2,
  },
  labelActive: {
    fontWeight: "800",
    color: COLORS.navy,
  },
  labelIdle: {
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
});
