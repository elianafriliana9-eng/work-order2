import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";

interface FloatingCreateButtonProps {
  focused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
}

export function FloatingCreateButton({
  focused,
  onPress,
  onLongPress,
}: FloatingCreateButtonProps) {
  return (
    <View style={styles.slot}>
      <TouchableOpacity
        onPress={onPress}
        onLongPress={onLongPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityState={{ selected: focused }}
        accessibilityLabel="Buat Tiket Baru"
        style={styles.halo}
      >
        <View style={[styles.fab, focused && styles.fabFocused]}>
          <Ionicons name="add" size={28} color="#ffffff" />
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  halo: {
    top: -20,
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.navy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  fabFocused: {
    backgroundColor: COLORS.navyDark,
  },
});
