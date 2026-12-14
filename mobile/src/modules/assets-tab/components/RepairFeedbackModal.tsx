import { useEffect, useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { MobileRepair } from "../types/assets-tab.types";

interface RepairFeedbackModalProps {
  target: MobileRepair | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    rating: number;
    comment: string;
    confirmed: boolean;
  }) => void;
}

export function RepairFeedbackModal({
  target,
  submitting,
  onClose,
  onSubmit,
}: RepairFeedbackModalProps) {
  const [rating, setRating] = useState(5);
  const [confirmed, setConfirmed] = useState(true);
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (target) {
      setRating(5);
      setConfirmed(true);
      setComment("");
    }
  }, [target]);

  return (
    <Modal
      visible={Boolean(target)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.title}>Feedback Ticket Perbaikan</Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={20} color="#52525b" />
            </TouchableOpacity>
          </View>

          {target && (
            <Text style={styles.meta}>
              {target.ticket_number} • [{target.asset_tag}] {target.asset_name}
            </Text>
          )}

          <Text style={styles.label}>Penilaian Layanan IT Support</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setRating(s)}
                style={styles.starBtn}
              >
                <Ionicons
                  name={s <= rating ? "star" : "star-outline"}
                  size={28}
                  color={s <= rating ? "#f59e0b" : "#d4d4d8"}
                />
              </TouchableOpacity>
            ))}
            <Text style={styles.starScore}>{rating}/5</Text>
          </View>

          <Text style={styles.label}>Konfirmasi Kondisi Perangkat</Text>
          <View style={styles.confirmRow}>
            <TouchableOpacity
              style={[
                styles.confirmOption,
                confirmed && styles.confirmOptionActive,
              ]}
              onPress={() => setConfirmed(true)}
            >
              <Text
                style={[
                  styles.confirmText,
                  confirmed && styles.confirmTextActive,
                ]}
              >
                Sudah Normal (Selesai)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.confirmOption,
                !confirmed && styles.confirmOptionWarn,
              ]}
              onPress={() => setConfirmed(false)}
            >
              <Text
                style={[
                  styles.confirmText,
                  !confirmed && styles.confirmTextWarn,
                ]}
              >
                Belum Tuntas
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Catatan / Feedback (Opsional)</Text>
          <TextInput
            style={styles.input}
            value={comment}
            onChangeText={setComment}
            placeholder="Tulis catatan hasil perbaikan..."
            placeholderTextColor="#a1a1aa"
            multiline
            numberOfLines={3}
          />

          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            onPress={() => onSubmit({ rating, comment, confirmed })}
            disabled={submitting}
          >
            <Text style={styles.submitBtnText}>
              {submitting
                ? "Mengirim..."
                : confirmed
                ? "Kirim Feedback & Report ke Head IT"
                : "Kembalikan ke Eksekusi IT"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  card: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 16, fontWeight: "800", color: "#18181b" },
  meta: { fontSize: 12, color: "#71717a" },
  label: { fontSize: 12, fontWeight: "700", color: "#3f3f46", marginTop: 4 },
  starsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  starBtn: { padding: 2 },
  starScore: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: "800",
    color: "#18181b",
  },
  confirmRow: { flexDirection: "row", gap: 8 },
  confirmOption: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e4e4e7",
    alignItems: "center",
  },
  confirmOptionActive: { backgroundColor: "#ecfdf5", borderColor: "#10b981" },
  confirmOptionWarn: { backgroundColor: "#fffbeb", borderColor: "#f59e0b" },
  confirmText: { fontSize: 12, fontWeight: "700", color: "#71717a" },
  confirmTextActive: { color: "#047857" },
  confirmTextWarn: { color: "#b45309" },
  input: {
    borderWidth: 1,
    borderColor: "#e4e4e7",
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    color: "#18181b",
    minHeight: 74,
    textAlignVertical: "top",
  },
  submitBtn: {
    marginTop: 6,
    backgroundColor: "#1A365D",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  submitBtnText: { color: "#ffffff", fontSize: 13.5, fontWeight: "800" },
});
