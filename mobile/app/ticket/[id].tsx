import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, type BadgeTone } from "@/components/atoms/Badge";
import { supabase } from "@/lib/supabase";
import { buildModuleQueues, fetchOngoingPipeline } from "@/modules/home";
import { COLORS, RADII } from "@/theme/tokens";

interface WorkOrderDetail {
  id: string;
  title: string;
  brand: string;
  category: string;
  description: string;
  status: string;
  priority: string;
  deadline: string;
  created_at: string;
  urgent_reason?: string | null;
  admin_notes?: string | null;
  // Design fields
  outlets?: string[] | null;
  dimension?: string | null;
  concept?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  tertiary_color?: string | null;
  final_design_urls?: string[] | null;
  final_design_gdrive_link?: string | null;
  // Dev / Asset fields
  task_type?: string | null;
  platform?: string | null;
  module_affected?: string | null;
  reproduction_steps?: string | null;
  user_flow?: string | null;
  // Meeting fields
  meeting_type?: string | null;
  meeting_date?: string | null;
  meeting_link?: string | null;
}

interface AttachmentItem {
  id: string;
  file_url: string;
  file_type?: string | null;
}

const WO_STEPS = [
  { key: "Open", label: "Open" },
  { key: "Verified", label: "Verifikasi" },
  { key: "Execution", label: "Eksekusi" },
  { key: "Review", label: "Review" },
  { key: "Completed", label: "Selesai" },
] as const;

function getStepIndex(status: string): number {
  switch (status) {
    case "Open":
    case "Incoming":
      return 0;
    case "Verified":
      return 1;
    case "Execution":
    case "On Progress":
      return 2;
    case "Review":
      return 3;
    case "Completed":
      return 4;
    default:
      return -1;
  }
}

function getCategoryTone(category: string): BadgeTone {
  if (category === "Design") return "pink";
  if (category === "Programming") return "info";
  return "success";
}

function resolveMeetingRoom(ticket: WorkOrderDetail): string {
  if (ticket.meeting_link) {
    const cleaned = ticket.meeting_link.replace(/\/+$/, "");
    const lastSegment = cleaned.split("/").pop();
    if (lastSegment && lastSegment !== "meet") return lastSegment;
  }
  return `ticket-${ticket.id}`;
}

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const ticketId = String(id || "").trim();
  const router = useRouter();

  const [ticket, setTicket] = useState<WorkOrderDetail | null>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [queueInfo, setQueueInfo] = useState<{
    position: number;
    total: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!ticketId) return;
    setRefreshing(true);
    try {
      const [woRes, attRes, pipeline] = await Promise.all([
        supabase
          .from("work_orders")
          .select("*")
          .eq("id", ticketId)
          .maybeSingle(),
        supabase
          .from("work_order_attachments")
          .select("id, file_url, file_type")
          .eq("wo_id", ticketId),
        fetchOngoingPipeline(),
      ]);

      if (woRes.data) {
        setTicket(woRes.data as WorkOrderDetail);
      }
      setAttachments((attRes.data as AttachmentItem[]) || []);

      const queues = buildModuleQueues(pipeline);
      let found: { position: number; total: number } | null = null;
      for (const list of Object.values(queues)) {
        const match = list.find((q) => q.id === ticketId);
        if (match) {
          found = { position: match.queueNumber, total: match.moduleTotal };
          break;
        }
      }
      setQueueInfo(found);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ticketId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.navy} />
        <Text style={styles.loadingText}>Memuat detail tiket...</Text>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={styles.center}>
        <Ionicons
          name="alert-circle-outline"
          size={36}
          color={COLORS.textMuted}
        />
        <Text style={styles.emptyTitle}>Tiket tidak ditemukan</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Kembali</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const stepIdx = getStepIndex(ticket.status);
  const isClosed = ["Completed", "Rejected"].includes(ticket.status);
  const isAsset = ticket.category === "Asset";
  const hasOnlineMeeting =
    !isAsset && ticket.meeting_type === "Online" && !isClosed;
  const colorSwatches = [
    { label: "Primer", value: ticket.primary_color },
    { label: "Sekunder", value: ticket.secondary_color },
    { label: "Tersier", value: ticket.tertiary_color },
  ].filter((c) => Boolean(c.value));

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={loadDetail} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Stack.Screen options={{ title: ticket.title || "Detail Tiket" }} />

      {/* Header Summary Card */}
      <View style={styles.heroCard}>
        <View style={styles.badgeRow}>
          <Badge
            label={ticket.category}
            tone={getCategoryTone(ticket.category)}
          />
          {queueInfo && (
            <Badge
              label={`Antrian #${queueInfo.position} dari ${queueInfo.total}`}
              tone="info"
            />
          )}
          <Badge label={ticket.status} tone="neutral" />
        </View>

        <Text style={styles.title}>{ticket.title}</Text>

        <View style={styles.metaGrid}>
          <View style={styles.metaChip}>
            <Ionicons
              name="business-outline"
              size={13}
              color={COLORS.navy}
            />
            <Text style={styles.metaChipText}>{ticket.brand || "-"}</Text>
          </View>
          <View
            style={[
              styles.metaChip,
              ticket.priority === "P1" && styles.metaChipUrgent,
            ]}
          >
            <Ionicons
              name="flag-outline"
              size={13}
              color={ticket.priority === "P1" ? COLORS.danger : COLORS.navy}
            />
            <Text
              style={[
                styles.metaChipText,
                ticket.priority === "P1" && styles.metaChipTextUrgent,
              ]}
            >
              Prioritas {ticket.priority}
            </Text>
          </View>
          <View style={styles.metaChip}>
            <Ionicons
              name="calendar-outline"
              size={13}
              color={COLORS.navy}
            />
            <Text style={styles.metaChipText}>
              Target {ticket.deadline || "-"}
            </Text>
          </View>
        </View>

        {/* Progress Stepper */}
        {ticket.status !== "Rejected" && (
          <View style={styles.stepperRow}>
            {WO_STEPS.map((st, idx) => {
              const done = stepIdx > idx || (stepIdx === 4 && idx === 4);
              const active = stepIdx === idx && stepIdx < 4;
              return (
                <View key={st.key} style={styles.stepperCol}>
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
                    {st.label}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Primary Action CTA: Open Chat (Asset) or Join LiveKit (Design/Dev) */}
      {isAsset ? (
        <TouchableOpacity
          style={[styles.primaryCta, isClosed && styles.primaryCtaClosed]}
          onPress={() =>
            router.push({
              pathname: "/repair-chat/[id]",
              params: { id: ticket.id, source: "work_order" },
            })
          }
          activeOpacity={0.85}
        >
          <Ionicons
            name={
              isClosed
                ? "lock-closed-outline"
                : "chatbubble-ellipses-outline"
            }
            size={17}
            color={isClosed ? "#52525b" : "#ffffff"}
          />
          <Text
            style={[
              styles.primaryCtaText,
              isClosed && styles.primaryCtaTextClosed,
            ]}
          >
            {isClosed ? "Lihat Riwayat Chat (Closed)" : "Open Chat IT Support"}
          </Text>
        </TouchableOpacity>
      ) : hasOnlineMeeting ? (
        <TouchableOpacity
          style={styles.primaryCta}
          onPress={() =>
            router.push({
              pathname: "/meeting/[room]",
              params: {
                room: resolveMeetingRoom(ticket),
                title: ticket.title,
              },
            })
          }
          activeOpacity={0.85}
        >
          <Ionicons name="videocam" size={17} color="#ffffff" />
          <Text style={styles.primaryCtaText}>
            Join Online Meeting (LiveKit)
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* Deskripsi / Brief */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Deskripsi / Brief</Text>
        <Text style={styles.bodyText}>
          {ticket.description || "Tidak ada deskripsi tambahan."}
        </Text>
        {Boolean(ticket.urgent_reason) && (
          <View style={styles.urgentBox}>
            <Text style={styles.urgentLabel}>Alasan Urgensi (P1)</Text>
            <Text style={styles.urgentText}>{ticket.urgent_reason}</Text>
          </View>
        )}
      </View>

      {/* Design Details */}
      {ticket.category === "Design" && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Detail Creative Design</Text>

          {Array.isArray(ticket.outlets) && ticket.outlets.length > 0 && (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Outlet Tujuan</Text>
              <View style={styles.pillWrap}>
                {ticket.outlets.map((o) => (
                  <View key={o} style={styles.outletPill}>
                    <Ionicons
                      name="storefront-outline"
                      size={12}
                      color={COLORS.navy}
                    />
                    <Text style={styles.outletPillText}>{o}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {Boolean(ticket.dimension) && (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Dimensi / Ukuran</Text>
              <Text style={styles.bodyText}>{ticket.dimension}</Text>
            </View>
          )}

          {Boolean(ticket.concept) && (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Konsep Visual</Text>
              <Text style={styles.bodyText}>{ticket.concept}</Text>
            </View>
          )}

          {colorSwatches.length > 0 && (
            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Palet Warna</Text>
              <View style={styles.swatchRow}>
                {colorSwatches.map((c) => (
                  <View key={c.label} style={styles.swatchItem}>
                    <View
                      style={[
                        styles.swatchDot,
                        { backgroundColor: c.value || COLORS.navy },
                      ]}
                    />
                    <View>
                      <Text style={styles.swatchLabel}>{c.label}</Text>
                      <Text style={styles.swatchHex}>
                        {(c.value || "").toUpperCase()}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {Boolean(ticket.final_design_gdrive_link) && (
            <TouchableOpacity
              style={styles.linkBtn}
              onPress={() =>
                Linking.openURL(ticket.final_design_gdrive_link!)
              }
            >
              <Ionicons name="folder-open-outline" size={16} color={COLORS.navy} />
              <Text style={styles.linkBtnText}>Buka Link Final Design</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Programming Details */}
      {ticket.category === "Programming" &&
        (ticket.task_type ||
          ticket.platform ||
          ticket.module_affected ||
          ticket.reproduction_steps ||
          ticket.user_flow) && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Detail Software Development</Text>
            {Boolean(ticket.task_type) && (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Tipe Pekerjaan</Text>
                <Text style={styles.bodyText}>{ticket.task_type}</Text>
              </View>
            )}
            {Boolean(ticket.platform) && (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Platform</Text>
                <Text style={styles.bodyText}>{ticket.platform}</Text>
              </View>
            )}
            {Boolean(ticket.module_affected) && (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Modul Terdampak</Text>
                <Text style={styles.bodyText}>{ticket.module_affected}</Text>
              </View>
            )}
            {Boolean(ticket.reproduction_steps) && (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Langkah Reproduksi</Text>
                <Text style={styles.bodyText}>{ticket.reproduction_steps}</Text>
              </View>
            )}
            {Boolean(ticket.user_flow) && (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Alur Pengguna</Text>
                <Text style={styles.bodyText}>{ticket.user_flow}</Text>
              </View>
            )}
          </View>
        )}

      {/* Meeting Schedule (Non-Asset) */}
      {!isAsset && Boolean(ticket.meeting_type) && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Jadwal Meeting</Text>
          <View style={styles.infoRow}>
            <Ionicons
              name={
                ticket.meeting_type === "Online"
                  ? "videocam-outline"
                  : "location-outline"
              }
              size={16}
              color={COLORS.navy}
            />
            <Text style={styles.bodyText}>
              {ticket.meeting_type === "Online"
                ? "Online Meeting (LiveKit)"
                : "Offline Meeting (Kantor IT)"}
              {ticket.meeting_date
                ? ` · ${new Date(ticket.meeting_date).toLocaleString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}`
                : ""}
            </Text>
          </View>
        </View>
      )}

      {/* Admin Notes */}
      {Boolean(ticket.admin_notes) && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Catatan Tim IT</Text>
          <Text style={styles.bodyText}>{ticket.admin_notes}</Text>
        </View>
      )}

      {/* Attachments */}
      {attachments.length > 0 && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>
            Lampiran ({attachments.length})
          </Text>
          {attachments.map((att, index) => (
            <TouchableOpacity
              key={att.id}
              style={styles.linkBtn}
              onPress={() => Linking.openURL(att.file_url)}
            >
              <Ionicons
                name="document-attach-outline"
                size={16}
                color={COLORS.navy}
              />
              <Text style={styles.linkBtnText} numberOfLines={1}>
                Lampiran #{index + 1}
              </Text>
              <Ionicons
                name="open-outline"
                size={14}
                color={COLORS.textSecondary}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={styles.createdFoot}>
        Dibuat pada{" "}
        {new Date(ticket.created_at).toLocaleString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
  },
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: "600",
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  backBtn: {
    marginTop: 6,
    backgroundColor: COLORS.navy,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  backBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    gap: 10,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.navySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  metaChipUrgent: {
    backgroundColor: "#fef2f2",
  },
  metaChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.navyDark,
  },
  metaChipTextUrgent: {
    color: COLORS.danger,
  },
  stepperRow: {
    flexDirection: "row",
    gap: 5,
    marginTop: 4,
  },
  stepperCol: {
    flex: 1,
    gap: 4,
  },
  stepperBar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
  stepperBarDone: {
    backgroundColor: "#10b981",
  },
  stepperBarActive: {
    backgroundColor: COLORS.navy,
  },
  stepperLabel: {
    fontSize: 9.5,
    fontWeight: "600",
    color: COLORS.textMuted,
    textAlign: "center",
  },
  stepperLabelDone: {
    color: "#059669",
  },
  stepperLabelActive: {
    color: COLORS.navy,
    fontWeight: "800",
  },
  primaryCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.navy,
    borderRadius: RADII.lg,
    paddingVertical: 14,
  },
  primaryCtaClosed: {
    backgroundColor: COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  primaryCtaText: {
    color: "#ffffff",
    fontSize: 13.5,
    fontWeight: "800",
  },
  primaryCtaTextClosed: {
    color: "#52525b",
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.navyDark,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  bodyText: {
    fontSize: 13.5,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  urgentBox: {
    backgroundColor: "#fef2f2",
    borderRadius: RADII.md,
    padding: 10,
    gap: 3,
  },
  urgentLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.danger,
  },
  urgentText: {
    fontSize: 12.5,
    color: "#991b1b",
    lineHeight: 18,
  },
  detailBlock: {
    gap: 4,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  pillWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  outletPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  outletPillText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.navyDark,
  },
  swatchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 2,
  },
  swatchItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  swatchDot: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  swatchLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.textSecondary,
  },
  swatchHex: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.navySoft,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADII.md,
  },
  linkBtnText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.navyDark,
  },
  createdFoot: {
    textAlign: "center",
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
