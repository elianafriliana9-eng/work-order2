import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/theme/tokens";
import type { MeetingType, PickedFile } from "../types/design-order.types";
import { designStepStyles as styles } from "./designStepStyles";

interface DesignStep5ReviewProps {
  files: PickedFile[];
  submitting: boolean;
  onPickFiles: () => void;
  onRemoveFile: (index: number) => void;
  title: string;
  brand: string;
  selectedOutlets: string[];
  isUrgent: boolean;
  meetingType: MeetingType;
  meetingDate: string;
  deadline: string;
  confirmSOP: boolean;
  onToggleSOP: () => void;
}

export function DesignStep5Review({
  files,
  submitting,
  onPickFiles,
  onRemoveFile,
  title,
  brand,
  selectedOutlets,
  isUrgent,
  meetingType,
  meetingDate,
  deadline,
  confirmSOP,
  onToggleSOP,
}: DesignStep5ReviewProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionTitleRow}>
        <Ionicons name="cloud-upload-outline" size={20} color={COLORS.navy} />
        <Text style={styles.sectionTitle}>Lampiran & Review</Text>
      </View>

      <TouchableOpacity
        style={styles.uploadZone}
        onPress={onPickFiles}
        disabled={submitting}
        activeOpacity={0.75}
      >
        <Ionicons name="cloud-upload-outline" size={32} color="#71717a" />
        <Text style={styles.uploadTitle}>Upload Referensi</Text>
        <Text style={styles.uploadSub}>
          Gunakan file gambar (JPG/PNG), PDF, atau Word (Opsional).
        </Text>
      </TouchableOpacity>

      {files.length > 0 && (
        <View style={styles.fileList}>
          <Text style={styles.fileCountText}>{files.length} file terpilih</Text>
          {files.map((file, idx) => (
            <View key={`${file.name}-${idx}`} style={styles.fileRow}>
              <View style={styles.fileInfo}>
                <Ionicons
                  name="document-attach-outline"
                  size={18}
                  color="#18181b"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fileName} numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text style={styles.fileSize}>
                    {(file.size / 1024).toFixed(1)} KB
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => onRemoveFile(idx)}
                style={styles.removeBtn}
              >
                <Text style={styles.removeBtnText}>Hapus</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <View style={styles.summaryCard}>
        <Text style={styles.summaryHeading}>Ringkasan Tiket</Text>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Judul</Text>
          <Text style={styles.summaryVal} numberOfLines={2}>
            {title.trim()}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Brand</Text>
          <Text style={styles.summaryVal}>{brand}</Text>
        </View>
        {selectedOutlets.length > 0 && (
          <View style={styles.summaryRow}>
            <Text style={styles.summaryKey}>Titik Outlet</Text>
            <Text style={styles.summaryVal} numberOfLines={3}>
              {selectedOutlets.join(", ")}
            </Text>
          </View>
        )}
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Prioritas</Text>
          <Text
            style={[
              styles.summaryVal,
              { color: isUrgent ? "#dc2626" : "#18181b" },
            ]}
          >
            {isUrgent ? "P1 (Urgent)" : "P2 (Reguler)"}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Meeting</Text>
          <Text style={styles.summaryVal}>
            {meetingType} • {meetingDate}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryKey}>Deadline</Text>
          <Text style={styles.summaryVal}>{deadline}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.sopBox}
        onPress={onToggleSOP}
        activeOpacity={0.8}
      >
        <Ionicons
          name={confirmSOP ? "checkbox" : "square-outline"}
          size={22}
          color={confirmSOP ? "#18181b" : "#71717a"}
        />
        <Text style={styles.sopText}>
          Saya mengonfirmasi bahwa pengerjaan dimulai setelah verifikasi Admin.
        </Text>
      </TouchableOpacity>
    </View>
  );
}
