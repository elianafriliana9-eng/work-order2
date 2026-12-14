import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADII } from "@/theme/tokens";
import {
  SERVICE_CARDS,
  type ServiceType,
} from "../types/asset-order.types";

interface ServiceTypeGridProps {
  value: ServiceType;
  onChange: (next: ServiceType) => void;
}

export function ServiceTypeGrid({ value, onChange }: ServiceTypeGridProps) {
  return (
    <View style={styles.grid}>
      {SERVICE_CARDS.map((item) => {
        const active = value === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            onPress={() => onChange(item.id)}
            activeOpacity={0.82}
            style={[styles.card, active && styles.cardActive]}
          >
            <View style={styles.topRow}>
              <View
                style={[styles.iconBubble, active && styles.iconBubbleActive]}
              >
                <Ionicons
                  name={item.icon}
                  size={18}
                  color={active ? "#ffffff" : COLORS.navy}
                />
              </View>
              {active && (
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={COLORS.navy}
                />
              )}
            </View>

            <Text style={[styles.title, active && styles.titleActive]}>
              {item.shortTitle}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {item.subtitle}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  card: {
    width: "48%",
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADII.lg,
    padding: 12,
    gap: 6,
  },
  cardActive: {
    backgroundColor: COLORS.navySoft,
    borderColor: COLORS.navy,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBubble: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: COLORS.navySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBubbleActive: {
    backgroundColor: COLORS.navy,
  },
  title: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  titleActive: {
    color: COLORS.navyDark,
  },
  subtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
});
