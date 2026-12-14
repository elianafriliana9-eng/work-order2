import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  REPAIR_STEPS,
  getRepairStepIndex,
  type MobileRepair,
} from "../types/assets-tab.types";

interface RepairTrackingCardProps {
  repair: MobileRepair;
  onOpenFeedback: (repair: MobileRepair) => void;
  onOpenChat: (repair: MobileRepair) => void;
}

export function RepairTrackingCard({
  repair: r,
  onOpenFeedback,
  onOpenChat,
}: RepairTrackingCardProps) {
  const stepIdx = getRepairStepIndex(r.status);
  const needsFeedback = r.status === "Result" && !r.feedback_submitted_at;
  const isClosed = ["Selesai", "Dibatalkan"].includes(r.status);

  return (
    <View style={[styles.card, needsFeedback && styles.cardHighlight]}>
      <View style={styles.rowBetween}>
        <Text style={styles.mono}>{r.ticket_number}</Text>
        <Text
          style={[
            styles.statusChip,
            r.status === "Selesai" && styles.statusChipDone,
            r.status === "Result" && styles.statusChipResult,
          ]}
        >
          {r.status}
        </Text>
      </View>

      <Text style={styles.itemTitle}>{r.issue_title}</Text>
      <Text style={styles.meta}>
        {r.repair_category} • [{r.asset_tag}] {r.asset_name}
      </Text>

      {r.status !== "Dibatalkan" && (
        <View style={styles.stepperRow}>
          {REPAIR_STEPS.map((label, idx) => {
            const done = stepIdx > idx || (stepIdx === 4 && idx === 4);
            const active = stepIdx === idx && stepIdx < 4;
            return (
              <View key={label} style={styles.stepperCol}>
                <View
                  style={[
                    styles.stepperBar,
                    done && styles.stepperBarDone,
                    active && styles.stepperBarActive,
                  ]}
                />
                <Text
                  style={[
                    styles.stepperLabel,
                    done && styles.stepperLabelDone,
                    active && styles.stepperLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {Boolean(r.resolution_notes) && (
        <Text style={styles.resultNote} numberOfLines={2}>
          Result IT: {r.resolution_notes}
        </Text>
      )}

      <Text style={styles.slaText}>
        {r.feedback_rating
          ? `Feedback ★ ${r.feedback_rating}/5 • Report otomatis ke Head IT`
          : r.sla_deadline
          ? `Target SLA IT: ${new Date(r.sla_deadline).toLocaleString("id-ID", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}`
          : "Menunggu penentuan Target SLA oleh Tim IT"}
      </Text>

      {needsFeedback && (
        <TouchableOpacity
          style={styles.feedbackBtn}
          onPress={() => onOpenFeedback(r)}
          activeOpacity={0.8}
        >
          <Ionicons name="star" size={14} color="#ffffff" />
          <Text style={styles.feedbackBtnText}>
            Beri Feedback Ticket (Report ke Head IT)
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={[styles.chatBtn, isClosed && styles.chatBtnClosed]}
        onPress={() => onOpenChat(r)}
        activeOpacity={0.8}
      >
        <Ionicons
          name={
            isClosed ? "lock-closed-outline" : "chatbubble-ellipses-outline"
          }
          size={15}
          color={isClosed ? "#52525b" : "#1A365D"}
        />
        <Text
          style={[styles.chatBtnText, isClosed && styles.chatBtnTextClosed]}
        >
          {isClosed ? "Lihat Riwayat Chat (Closed)" : "Chat IT Support"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e4e4e7",
  },
  cardHighlight: { borderColor: "#7c3aed", borderWidth: 1.5 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  mono: { fontSize: 11, fontWeight: "800", color: "#18181b" },
  statusChip: {
    fontSize: 11,
    fontWeight: "700",
    backgroundColor: "#f4f4f5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    color: "#18181b",
  },
  statusChipDone: { backgroundColor: "#dcfce7", color: "#15803d" },
  statusChipResult: { backgroundColor: "#f3e8ff", color: "#7e22ce" },
  itemTitle: { fontSize: 14, fontWeight: "700", color: "#18181b" },
  meta: { fontSize: 12, color: "#71717a", marginTop: 3 },
  stepperRow: {
    flexDirection: "row",
    gap: 4,
    marginTop: 10,
    marginBottom: 4,
  },
  stepperCol: { flex: 1, gap: 3 },
  stepperBar: { height: 4, borderRadius: 2, backgroundColor: "#e4e4e7" },
  stepperBarDone: { backgroundColor: "#10b981" },
  stepperBarActive: { backgroundColor: "#1A365D" },
  stepperLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: "#a1a1aa",
    textAlign: "center",
  },
  stepperLabelDone: { color: "#059669" },
  stepperLabelActive: { color: "#1A365D", fontWeight: "800" },
  resultNote: {
    fontSize: 11.5,
    color: "#15803d",
    backgroundColor: "#f0fdf4",
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 6,
  },
  slaText: { fontSize: 11, fontWeight: "700", color: "#27272a", marginTop: 6 },
  feedbackBtn: {
    marginTop: 10,
    backgroundColor: "#7c3aed",
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  feedbackBtnText: { color: "#ffffff", fontWeight: "700", fontSize: 12.5 },
  chatBtn: {
    marginTop: 8,
    backgroundColor: "#EEF3F9",
    borderColor: "#CBD5E1",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  chatBtnClosed: { backgroundColor: "#f4f4f5", borderColor: "#e4e4e7" },
  chatBtnText: { color: "#1A365D", fontWeight: "700", fontSize: 12.5 },
  chatBtnTextClosed: { color: "#52525b" },
});
