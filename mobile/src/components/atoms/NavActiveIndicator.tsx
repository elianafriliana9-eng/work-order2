import { StyleSheet, View } from "react-native";
import { COLORS } from "@/theme/tokens";

interface NavActiveIndicatorProps {
  visible: boolean;
}

export function NavActiveIndicator({ visible }: NavActiveIndicatorProps) {
  return <View style={[styles.bar, visible && styles.barVisible]} />;
}

const styles = StyleSheet.create({
  bar: {
    width: 18,
    height: 3,
    borderRadius: 99,
    marginTop: 3,
    backgroundColor: "transparent",
  },
  barVisible: {
    backgroundColor: COLORS.navy,
  },
});
