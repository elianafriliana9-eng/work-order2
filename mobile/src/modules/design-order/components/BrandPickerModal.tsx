import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BRAND_OPTIONS } from "@/constants/domain";
import { COLORS } from "@/theme/tokens";

interface BrandPickerModalProps {
  visible: boolean;
  selectedBrand: string;
  onSelect: (brand: string) => void;
  onClose: () => void;
}

export function BrandPickerModal({
  visible,
  selectedBrand,
  onSelect,
  onClose,
}: BrandPickerModalProps) {
  const [search, setSearch] = useState("");

  const filteredBrands = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return BRAND_OPTIONS;
    return BRAND_OPTIONS.filter((b) => b.toLowerCase().includes(q));
  }, [search]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={styles.title}>Pilih Brand / Project</Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color="#71717a" />
            </TouchableOpacity>
          </View>

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={16} color="#a1a1aa" />
            <TextInput
              style={styles.searchInput}
              placeholder="Cari brand..."
              placeholderTextColor="#a1a1aa"
              value={search}
              onChangeText={setSearch}
            />
          </View>

          <ScrollView
            style={styles.list}
            keyboardShouldPersistTaps="handled"
          >
            {filteredBrands.map((b) => {
              const active = selectedBrand === b;
              return (
                <TouchableOpacity
                  key={b}
                  style={[styles.optionRow, active && styles.optionRowActive]}
                  onPress={() => {
                    onSelect(b);
                    onClose();
                  }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      active && styles.optionTextActive,
                    ]}
                  >
                    {b}
                  </Text>
                  {active && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={COLORS.navy}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(9,9,11,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: "75%",
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: "#18181b",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f4f4f5",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: "#18181b",
  },
  list: {
    maxHeight: 360,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  optionRowActive: {
    backgroundColor: COLORS.navySoft,
  },
  optionText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#27272a",
  },
  optionTextActive: {
    color: COLORS.navy,
    fontWeight: "800",
  },
});
