import { Text, TextInput, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTimeField } from "@/components/molecules/DateTimeField";
import { COLORS } from "@/theme/tokens";
import { designStepStyles as styles } from "./designStepStyles";

interface DesignStep4TimelineProps {
  deadline: string;
  onChangeDeadline: (v: string) => void;
  minDeadlineDate: string;
  deadlinePresets: { label: string; value: string }[];
  deadlineWarning: string | null;
  isUrgent: boolean;
  urgentReason: string;
  onChangeUrgentReason: (v: string) => void;
}

export function DesignStep4Timeline({
  deadline,
  onChangeDeadline,
  minDeadlineDate,
  deadlinePresets,
  deadlineWarning,
  isUrgent,
  urgentReason,
  onChangeUrgentReason,
}: DesignStep4TimelineProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name="calendar-outline" size={20} color={COLORS.navy} />
        <Text style={styles.sectionTitle}>Timeline & Urgency</Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Target Deadline *</Text>
        <DateTimeField
          mode="date"
          value={deadline}
          onChange={onChangeDeadline}
          placeholder="Pilih tanggal deadline"
          minimumDate={new Date(`${minDeadlineDate}T00:00:00`)}
        />

        <View style={styles.presetRow}>
          {deadlinePresets.map((p) => (
            <TouchableOpacity
              key={p.label}
              onPress={() => onChangeDeadline(p.value)}
              style={[
                styles.presetChip,
                deadline === p.value && styles.presetChipActive,
              ]}
            >
              <Text
                style={[
                  styles.presetChipText,
                  deadline === p.value && styles.presetChipTextActive,
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {deadlineWarning ? (
          <View style={styles.warningBanner}>
            <Ionicons name="alert-circle" size={18} color="#dc2626" />
            <Text style={styles.warningText}>{deadlineWarning}</Text>
          </View>
        ) : (
          <Text style={styles.helperText}>
            Perhitungan SLA berdasarkan hari kerja (Senin–Jumat, tidak termasuk
            hari libur nasional). Minimal P1: {minDeadlineDate}.
          </Text>
        )}

        {isUrgent && !deadlineWarning && (
          <View style={styles.urgentBox}>
            <Text style={styles.urgentTitle}>
              Alasan Urgent (Prioritas P1) *
            </Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              multiline
              placeholder="Kenapa deadline ini mendesak?"
              placeholderTextColor="#a1a1aa"
              value={urgentReason}
              onChangeText={onChangeUrgentReason}
            />
          </View>
        )}
      </View>
    </View>
  );
}
