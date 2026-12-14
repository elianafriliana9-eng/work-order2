import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";
import { COLORS, RADII } from "@/theme/tokens";

interface ChatMessage {
  id: string;
  repair_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  message: string;
  created_at: string;
}

interface RepairTicketHeader {
  id: string;
  ticket_number: string;
  asset_tag: string;
  asset_name: string;
  issue_title: string;
  status: string;
  priority?: string;
  repair_category?: string;
  assigned_technician?: string | null;
  sla_deadline?: string | null;
  deadline?: string | null;
}

const CLOSED_STATUSES = new Set([
  "Selesai",
  "Dibatalkan",
  "Completed",
  "Rejected",
]);

function formatRoleBadge(role: string) {
  if (role === "it_support") return "IT Support";
  if (role === "head_it") return "Head of IT";
  if (role === "admin") return "Admin IT";
  return "Pelapor";
}

export default function RepairTicketChatScreen() {
  const { id, source } = useLocalSearchParams<{
    id?: string;
    source?: string;
  }>();
  const repairId = String(id || "").trim();
  const ticketSource: "asset_repair" | "work_order" =
    source === "work_order" ? "work_order" : "asset_repair";
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();

  const [ticket, setTicket] = useState<RepairTicketHeader | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const listRef = useRef<FlatList<ChatMessage>>(null);

  const isClosed = ticket ? CLOSED_STATUSES.has(ticket.status) : false;

  const loadChat = useCallback(async () => {
    if (!repairId) return;
    setLoading(true);
    try {
      const [woRes, linkedRepairRes, directRepairRes, msgRes] =
        await Promise.all([
          ticketSource === "work_order"
            ? supabase
                .from("work_orders")
                .select("id, title, brand, category, status, priority, deadline, platform")
                .eq("id", repairId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
          ticketSource === "work_order"
            ? supabase
                .from("asset_repairs")
                .select(
                  "id, ticket_number, asset_tag, asset_name, issue_title, status, priority, repair_category, assigned_technician, sla_deadline"
                )
                .eq("work_order_id", repairId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
          ticketSource === "asset_repair"
            ? supabase
                .from("asset_repairs")
                .select(
                  "id, ticket_number, asset_tag, asset_name, issue_title, status, priority, repair_category, assigned_technician, sla_deadline"
                )
                .eq("id", repairId)
                .maybeSingle()
            : Promise.resolve({ data: null }),
          supabase
            .from("asset_repair_chat_messages")
            .select("*")
            .eq("repair_id", repairId)
            .order("created_at", { ascending: true }),
        ]);

      const repairData = (linkedRepairRes.data || directRepairRes.data) as any;
      const woData = woRes.data as any;

      if (repairData) {
        setTicket({
          id: repairData.id,
          ticket_number: repairData.ticket_number,
          asset_tag: repairData.asset_tag || "UMUM",
          asset_name: repairData.asset_name || "Perangkat",
          issue_title: repairData.issue_title,
          status: repairData.status,
          priority: repairData.priority || "P2",
          repair_category: repairData.repair_category || "Hardware",
          assigned_technician: repairData.assigned_technician || null,
          sla_deadline: repairData.sla_deadline || null,
          deadline: woData?.deadline || null,
        });
      } else if (woData) {
        setTicket({
          id: woData.id,
          ticket_number: `AST-${String(woData.id).slice(0, 6).toUpperCase()}`,
          asset_tag: woData.category || "Asset",
          asset_name: woData.brand || "Manajemen Aset",
          issue_title: woData.title || "Tiket Aset",
          status: woData.status || "Open",
          priority: woData.priority || "P2",
          repair_category: woData.platform || "Aset",
          assigned_technician: null,
          sla_deadline: null,
          deadline: woData.deadline || null,
        });
      }

      if (msgRes.data) {
        setMessages(msgRes.data as ChatMessage[]);
      }
    } finally {
      setLoading(false);
    }
  }, [repairId, ticketSource]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  // Realtime subscription for incoming messages & ticket status changes
  useEffect(() => {
    if (!repairId) return;

    const channel = supabase
      .channel(`repair-chat-${repairId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "asset_repair_chat_messages",
          filter: `repair_id=eq.${repairId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
          setTimeout(
            () => listRef.current?.scrollToEnd({ animated: true }),
            80
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: ticketSource === "work_order" ? "work_orders" : "asset_repairs",
          filter: `id=eq.${repairId}`,
        },
        (payload) => {
          const updated = payload.new as any;
          setTicket((prev) =>
            prev ? { ...prev, status: updated.status ?? prev.status } : prev
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [repairId, ticketSource]);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || !user || !repairId || isClosed || sending) return;

    setSending(true);
    try {
      const senderName =
        profile?.full_name || user.email?.split("@")[0] || "Pengguna";
      const senderRole = profile?.role || "user";

      const { data, error } = await supabase
        .from("asset_repair_chat_messages")
        .insert([
          {
            repair_id: repairId,
            ticket_source: ticketSource,
            sender_id: user.id,
            sender_name: senderName,
            sender_role: senderRole,
            message: text,
          },
        ])
        .select()
        .single();

      if (error) {
        Alert.alert(
          "Tidak Dapat Mengirim Pesan",
          error.message.includes("row-level security")
            ? "Chat sudah ditutup karena tiket perbaikan telah selesai."
            : error.message
        );
        return;
      }

      setDraft("");
      if (data) {
        const inserted = data as ChatMessage;
        setMessages((prev) =>
          prev.some((m) => m.id === inserted.id) ? prev : [...prev, inserted]
        );
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
    >
      <Stack.Screen
        options={{
          title: ticket ? `Chat ${ticket.ticket_number}` : "Chat Tiket Perbaikan",
        }}
      />

      {/* Pinned Assigned Ticket Card at Top */}
      {ticket && (
        <View style={styles.ticketCardWrap}>
          <View style={styles.ticketCard}>
            <View style={styles.ticketTopRow}>
              <View style={styles.ticketBadgeRow}>
                <View style={styles.ticketNoPill}>
                  <Ionicons name="ticket-outline" size={11} color="#ffffff" />
                  <Text style={styles.ticketNoText}>{ticket.ticket_number}</Text>
                </View>
                {Boolean(ticket.priority) && (
                  <View
                    style={[
                      styles.prioPill,
                      ticket.priority === "P1" && styles.prioPillUrgent,
                    ]}
                  >
                    <Text
                      style={[
                        styles.prioText,
                        ticket.priority === "P1" && styles.prioTextUrgent,
                      ]}
                    >
                      {ticket.priority}
                    </Text>
                  </View>
                )}
              </View>

              <View
                style={[
                  styles.statusPill,
                  isClosed ? styles.statusPillClosed : styles.statusPillOpen,
                ]}
              >
                <Ionicons
                  name={isClosed ? "lock-closed" : "chatbubble-ellipses"}
                  size={11}
                  color={isClosed ? "#52525b" : COLORS.navy}
                />
                <Text
                  style={[
                    styles.statusText,
                    isClosed ? styles.statusTextClosed : styles.statusTextOpen,
                  ]}
                >
                  {isClosed ? `${ticket.status} • Closed` : ticket.status}
                </Text>
              </View>
            </View>

            <Text style={styles.ticketTitle} numberOfLines={2}>
              {ticket.issue_title}
            </Text>

            <View style={styles.ticketMetaRow}>
              <View style={styles.ticketMetaItem}>
                <Ionicons
                  name="hardware-chip-outline"
                  size={12}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.ticketSub} numberOfLines={1}>
                  [{ticket.asset_tag}] {ticket.asset_name}
                </Text>
              </View>
            </View>

            <View style={styles.ticketDivider} />

            <View style={styles.ticketFooterRow}>
              <View style={styles.ticketMetaItem}>
                <Ionicons
                  name="person-circle-outline"
                  size={14}
                  color={COLORS.navy}
                />
                <Text style={styles.assignedText} numberOfLines={1}>
                  IT:{" "}
                  {ticket.assigned_technician &&
                  ticket.assigned_technician !== "Belum ditugaskan"
                    ? ticket.assigned_technician
                    : "Tim IT Support"}
                </Text>
              </View>

              {(ticket.sla_deadline || ticket.deadline) && (
                <View style={styles.ticketMetaItem}>
                  <Ionicons
                    name="time-outline"
                    size={12}
                    color={COLORS.textSecondary}
                  />
                  <Text style={styles.ticketSub} numberOfLines={1}>
                    {ticket.sla_deadline
                      ? `SLA ${new Date(ticket.sla_deadline).toLocaleDateString(
                          "id-ID",
                          { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
                        )}`
                      : `Target ${ticket.deadline}`}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Messages List */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.navy} />
          <Text style={styles.emptyText}>Memuat percakapan tiket...</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() =>
            listRef.current?.scrollToEnd({ animated: false })
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons
                name="chatbubbles-outline"
                size={34}
                color={COLORS.textMuted}
              />
              <Text style={styles.emptyTitle}>Belum ada pesan</Text>
              <Text style={styles.emptyText}>
                {isClosed
                  ? "Tiket ini sudah ditutup tanpa riwayat percakapan."
                  : "Mulai chat dengan IT Support terkait kendala atau progres perbaikan aset ini."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isMine = item.sender_id === user?.id;
            return (
              <View
                style={[
                  styles.bubbleRow,
                  isMine ? styles.bubbleRowMine : styles.bubbleRowOther,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isMine ? styles.bubbleMine : styles.bubbleOther,
                  ]}
                >
                  {!isMine && (
                    <Text style={styles.senderMeta}>
                      {item.sender_name || "Tim IT"} ·{" "}
                      {formatRoleBadge(item.sender_role)}
                    </Text>
                  )}
                  <Text
                    style={[
                      styles.messageText,
                      isMine && styles.messageTextMine,
                    ]}
                  >
                    {item.message}
                  </Text>
                  <Text
                    style={[styles.timeText, isMine && styles.timeTextMine]}
                  >
                    {new Date(item.created_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Bottom Input Bar or Closed Banner */}
      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        {isClosed ? (
          <View style={styles.closedBanner}>
            <Ionicons name="lock-closed" size={16} color="#52525b" />
            <Text style={styles.closedText}>
              Chat ditutup karena tiket perbaikan sudah {ticket?.status}.
              Riwayat pesan tetap dapat dibaca.
            </Text>
          </View>
        ) : (
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={draft}
              onChangeText={setDraft}
              placeholder="Tulis pesan ke IT Support..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                (!draft.trim() || sending) && styles.sendBtnDisabled,
              ]}
              onPress={handleSend}
              disabled={!draft.trim() || sending}
              activeOpacity={0.8}
              accessibilityLabel="Kirim pesan"
            >
              <Ionicons name="send" size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  ticketCardWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    backgroundColor: COLORS.bg,
  },
  ticketCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.navyBorder,
    gap: 6,
  },
  ticketTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  ticketBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ticketNoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.navy,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ticketNoText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#ffffff",
  },
  prioPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  prioPillUrgent: {
    backgroundColor: "#fef2f2",
  },
  prioText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.textSecondary,
  },
  prioTextUrgent: {
    color: COLORS.danger,
  },
  ticketTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.textPrimary,
  },
  ticketMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ticketMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 1,
  },
  ticketSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    fontWeight: "500",
  },
  ticketDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  ticketFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  assignedText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: COLORS.navy,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  statusPillOpen: {
    backgroundColor: COLORS.navySoft,
  },
  statusPillClosed: {
    backgroundColor: COLORS.surfaceMuted,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: "800",
  },
  statusTextOpen: {
    color: COLORS.navy,
  },
  statusTextClosed: {
    color: "#52525b",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  listContent: {
    padding: 16,
    gap: 10,
    flexGrow: 1,
  },
  emptyBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 48,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  emptyText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 18,
  },
  bubbleRow: {
    flexDirection: "row",
    width: "100%",
  },
  bubbleRowMine: {
    justifyContent: "flex-end",
  },
  bubbleRowOther: {
    justifyContent: "flex-start",
  },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 16,
    gap: 3,
  },
  bubbleMine: {
    backgroundColor: COLORS.navy,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 4,
  },
  senderMeta: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.navy,
    marginBottom: 2,
  },
  messageText: {
    fontSize: 13.5,
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  messageTextMine: {
    color: "#ffffff",
  },
  timeText: {
    fontSize: 10,
    color: COLORS.textMuted,
    alignSelf: "flex-end",
    marginTop: 2,
  },
  timeTextMine: {
    color: "rgba(255,255,255,0.72)",
  },
  footer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  closedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  closedText: {
    flex: 1,
    fontSize: 12,
    color: "#52525b",
    fontWeight: "600",
    lineHeight: 17,
  },
});
