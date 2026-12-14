import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";
import type { BrandOutletRow } from "../types/design-order.types";
import { designStepStyles as styles } from "./designStepStyles";

interface DesignStep1BasicProps {
  title: string;
  onChangeTitle: (v: string) => void;
  brand: string;
  onOpenBrandModal: () => void;
  brandOutlets: BrandOutletRow[];
  loadingOutlets: boolean;
  selectedOutlets: string[];
  allOutletsSelected: boolean;
  onToggleOutlet: (name: string) => void;
  onToggleAllOutlets: () => void;
}

export function DesignStep1Basic({
  title,
  onChangeTitle,
  brand,
  onOpenBrandModal,
  brandOutlets,
  loadingOutlets,
  selectedOutlets,
  allOutletsSelected,
  onToggleOutlet,
  onToggleAllOutlets,
}: DesignStep1BasicProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name="document-text-outline" size={20} color={COLORS.navy} />
        <Text style={styles.sectionTitle}>Informasi Dasar</Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Judul Pekerjaan *</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Revisi Banner Promo Akhir Tahun Website"
          placeholderTextColor="#a1a1aa"
          value={title}
          onChangeText={onChangeTitle}
        />
        <Text style={styles.helperText}>Minimal 5 karakter.</Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Brand / Project *</Text>
        <TouchableOpacity
          style={styles.dropdownTrigger}
          onPress={onOpenBrandModal}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.dropdownText,
              !brand && styles.dropdownPlaceholder,
            ]}
          >
            {brand || "Pilih Brand / Project"}
          </Text>
          <Ionicons name="chevron-down" size={18} color="#71717a" />
        </TouchableOpacity>
      </View>

      {brand ? (
        <View style={styles.outletBox}>
          <View style={styles.outletHeader}>
            <View style={styles.outletTitleRow}>
              <Ionicons name="location-outline" size={16} color={COLORS.navy} />
              <Text style={styles.outletTitle}>Titik Outlet ({brand})</Text>
            </View>
            {brandOutlets.length > 0 && (
              <TouchableOpacity onPress={onToggleAllOutlets}>
                <Text style={styles.selectAllText}>
                  {allOutletsSelected ? "Hapus Semua" : "Pilih Semua"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {loadingOutlets ? (
            <View style={styles.outletLoadingRow}>
              <ActivityIndicator size="small" color={COLORS.navy} />
              <Text style={styles.outletEmptyText}>Memuat titik outlet...</Text>
            </View>
          ) : brandOutlets.length === 0 ? (
            <Text style={styles.outletEmptyText}>
              Belum ada titik outlet terdaftar untuk brand {brand}. Admin dapat
              menambahkannya di Web Admin (Master Outlet).
            </Text>
          ) : (
            <View style={styles.outletList}>
              {brandOutlets.map((o) => {
                const checked = selectedOutlets.includes(o.outlet_name);
                return (
                  <TouchableOpacity
                    key={o.id}
                    style={[
                      styles.outletItem,
                      checked && styles.outletItemActive,
                    ]}
                    onPress={() => onToggleOutlet(o.outlet_name)}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={checked ? "checkbox" : "square-outline"}
                      size={20}
                      color={checked ? COLORS.navy : "#71717a"}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.outletName,
                          checked && styles.outletNameActive,
                        ]}
                      >
                        {o.outlet_name}
                      </Text>
                      {o.location_detail ? (
                        <Text style={styles.outletDetail}>
                          {o.location_detail}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}
