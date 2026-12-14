import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarButtonProps } from "@react-navigation/bottom-tabs";
import { COLORS } from "@/theme/tokens";

export function CenterCreateTabButton({
  onPress,
  accessibilityState,
}: BottomTabBarButtonProps) {
  const isFocused = Boolean(accessibilityState?.selected);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={styles.container}
    >
      <View
        style={[
          styles.fab,
          isFocused ? styles.fabFocused : styles.fabDefault,
        ]}
      >
        <Ionicons name="add" size={28} color="#ffffff" />
      </View>
      <Text
        style={[
          styles.label,
          isFocused ? styles.labelFocused : styles.labelDefault,
        ]}
      >
        Buat Tiket
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    top: -16,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: "#ffffff",
    shadowColor: "#1A365D",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  fabDefault: {
    backgroundColor: "#1A365D",
  },
  fabFocused: {
    backgroundColor: "#0F2744",
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    marginTop: 3,
  },
  labelDefault: {
    color: "#1A365D",
  },
  labelFocused: {
    color: "#0F2744",
  },
});
