import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DateTimeField } from "@/components/molecules/DateTimeField";
import { COLORS } from "@/theme/tokens";
import type { MeetingType } from "../types/design-order.types";
import { designStepStyles as styles } from "./designStepStyles";

interface DesignStep3MeetingProps {
  meetingType: MeetingType;
  onChangeMeetingType: (v: MeetingType) => void;
  meetingDate: string;
  onChangeMeetingDate: (v: string) => void;
  meetingPresets: { label: string; value: string }[];
}

export function DesignStep3Meeting({
  meetingType,
  onChangeMeetingType,
  meetingDate,
  onChangeMeetingDate,
  meetingPresets,
}: DesignStep3MeetingProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name="people-outline" size={20} color={COLORS.navy} />
        <Text style={styles.sectionTitle}>Jadwal Face-to-Face Meeting</Text>
      </View>
      <Text style={styles.stepDesc}>
        Pilih jadwal untuk mendiskusikan brief secara langsung dengan tim
        Design.
      </Text>

      <View style={styles.meetingGrid}>
        {(
          [
            {
              id: "Online" as const,
              icon: "videocam-outline" as const,
              label: "Online Meeting",
              sub: "VIA LIVEKIT (INTERNAL)",
            },
            {
              id: "Offline" as const,
              icon: "location-outline" as const,
              label: "Offline / In-Person",
              sub: "DI KANTOR IT",
            },
          ] as const
        ).map((item) => {
          const active = meetingType === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => onChangeMeetingType(item.id)}
              style={[styles.meetingCard, active && styles.meetingCardActive]}
            >
              <Ionicons
                name={item.icon}
                size={26}
                color={active ? "#18181b" : "#71717a"}
              />
              <Text
                style={[
                  styles.meetingLabel,
                  active && styles.meetingLabelActive,
                ]}
              >
                {item.label}
              </Text>
              <Text style={styles.meetingSub}>{item.sub}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Tanggal & Waktu Meeting *</Text>
        <DateTimeField
          mode="datetime"
          value={meetingDate}
          onChange={onChangeMeetingDate}
          placeholder="Pilih tanggal & jam meeting"
          minimumDate={new Date()}
        />
        <View style={styles.presetRow}>
          {meetingPresets.map((p) => (
            <TouchableOpacity
              key={p.value}
              onPress={() => onChangeMeetingDate(p.value)}
              style={[
                styles.presetChip,
                meetingDate === p.value && styles.presetChipActive,
              ]}
            >
              <Text
                style={[
                  styles.presetChipText,
                  meetingDate === p.value && styles.presetChipTextActive,
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {meetingType === "Online" && (
        <View style={styles.infoBanner}>
          <Ionicons name="videocam" size={18} color={COLORS.navy} />
          <Text style={styles.infoBannerText}>
            Room video call internal (LiveKit) akan otomatis dibuat untuk tiket
            ini.
          </Text>
        </View>
      )}
    </View>
  );
}
