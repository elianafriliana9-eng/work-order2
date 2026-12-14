import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS, RADII } from "@/theme/tokens";
import {
  URGENCY_CARDS,
  type UrgencyLevel,
} from "../types/asset-order.types";

interface UrgencySelectorProps {
  value: UrgencyLevel;
  onChange: (next: UrgencyLevel) => void;
}

export function UrgencySelector({ value, onChange }: UrgencySelectorProps) {
  return (
    <View style={styles.row}>
      {URGENCY_CARDS.map((u) => {
        const active = value === u.id;
        const urgentActive = active && Boolean(u.isUrgent);
        return (
          <TouchableOpacity
            key={u.id}
            onPress={() => onChange(u.id)}
            activeOpacity={0.82}
            style={[
              styles.card,
              active && styles.cardActive,
              urgentActive && styles.cardUrgent,
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                active && styles.iconWrapActive,
                urgentActive && styles.iconWrapUrgent,
              ]}
            >
              <Ionicons
                name={u.icon}
                size={16}
                color={
                  active
                    ? "#ffffff"
                    : u.isUrgent
                    ? COLORS.danger
                    : COLORS.navy
                }
              />
            </View>
            <Text
              style={[
                styles.title,
                active && styles.titleActive,
                urgentActive && styles.titleUrgent,
              ]}
            >
              {u.title}
            </Text>
            <Text style={styles.sub}>{u.sub}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 8,
  },
  card: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    gap: 4,
  },
  cardActive: {
    backgroundColor: COLORS.navySoft,
    borderColor: COLORS.navy,
  },
  cardUrgent: {
    backgroundColor: "#fef2f2",
    borderColor: COLORS.danger,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.navySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  iconWrapActive: {
    backgroundColor: COLORS.navy,
  },
  iconWrapUrgent: {
    backgroundColor: COLORS.danger,
  },
  title: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  titleActive: {
    color: COLORS.navyDark,
  },
  titleUrgent: {
    color: COLORS.danger,
  },
  sub: {
    fontSize: 10.5,
    color: COLORS.textSecondary,
    fontWeight: "600",
  },
});
