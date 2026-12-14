"use client";

import React, { useEffect, useRef, useState } from "react";
import { Lock, MessageSquare, Send } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { RepairStatus, UserRolePermission } from "../types/asset";

interface RepairChatMessage {
  id: string;
  repair_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  message: string;
  created_at: string;
}

interface AssetRepairChatPanelProps {
  repairId: string;
  ticketSource?: "asset_repair" | "work_order";
  ticketStatus: RepairStatus | string;
  userRole: UserRolePermission;
  actorName: string;
}

function formatRoleLabel(role: string) {
  if (role === "it_support") return "IT Support";
  if (role === "head_it") return "Head of IT";
  if (role === "admin") return "Admin IT";
  return "Pelapor";
}

export function AssetRepairChatPanel({
  repairId,
  ticketSource = "asset_repair",
  ticketStatus,
  userRole,
  actorName,
}: AssetRepairChatPanelProps) {
  const [messages, setMessages] = useState<RepairChatMessage[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const isClosed = ["Selesai", "Dibatalkan", "Completed", "Rejected"].includes(
    ticketStatus
  );

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const [{ data: authData }, { data: msgData }] = await Promise.all([
          supabase.auth.getUser(),
          supabase
            .from("asset_repair_chat_messages")
            .select("*")
            .eq("repair_id", repairId)
            .order("created_at", { ascending: true }),
        ]);
        if (!active) return;
        setCurrentUserId(authData.user?.id || null);
        setMessages((msgData as RepairChatMessage[]) || []);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    const channel = supabase
      .channel(`web-repair-chat-${repairId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "asset_repair_chat_messages",
          filter: `repair_id=eq.${repairId}`,
        },
        (payload: { new: unknown }) => {
          const incoming = payload.new as RepairChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [repairId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !currentUserId || isClosed || sending) return;

    setSending(true);
    try {
      const dbRole =
        userRole === "head_it"
          ? "head_it"
          : userRole === "it_support"
          ? "it_support"
          : "user";

      const { data, error } = await supabase
        .from("asset_repair_chat_messages")
        .insert([
          {
            repair_id: repairId,
            ticket_source: ticketSource,
            sender_id: currentUserId,
            sender_name: actorName,
            sender_role: dbRole,
            message: text,
          },
        ])
        .select()
        .single();

      if (error) {
        alert("Gagal mengirim pesan: " + error.message);
        return;
      }

      setDraft("");
      if (data) {
        const inserted = data as RepairChatMessage;
        setMessages((prev) =>
          prev.some((m) => m.id === inserted.id) ? prev : [...prev, inserted]
        );
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold uppercase tracking-wider text-[11px] text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
          <MessageSquare size={13} className="text-blue-600 dark:text-blue-400" />
          Chat Tiket Perbaikan ({messages.length})
        </h3>
        <span
          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
            isClosed
              ? "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
          }`}
        >
          {isClosed ? (
            <>
              <Lock size={10} /> Chat Closed
            </>
          ) : (
            "Chat Aktif"
          )}
        </span>
      </div>

      {/* Messages Box */}
      <div className="max-h-64 overflow-y-auto space-y-2.5 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-800">
        {loading ? (
          <p className="text-center text-[11px] text-muted-foreground py-4">
            Memuat chat...
          </p>
        ) : messages.length === 0 ? (
          <p className="text-center text-[11px] text-muted-foreground py-4">
            {isClosed
              ? "Tidak ada riwayat chat pada tiket ini."
              : "Belum ada pesan. Kirim pesan untuk berkoordinasi langsung dengan pelapor/IT Support."}
          </p>
        ) : (
          messages.map((m) => {
            const isMine = m.sender_id === currentUserId;
            return (
              <div
                key={m.id}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[82%] px-3 py-2 rounded-2xl text-xs space-y-1 ${
                    isMine
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-br-sm"
                      : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-bl-sm"
                  }`}
                >
                  {!isMine && (
                    <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                      {m.sender_name || "User"} · {formatRoleLabel(m.sender_role)}
                    </div>
                  )}
                  <p className="leading-relaxed whitespace-pre-wrap">
                    {m.message}
                  </p>
                  <div
                    className={`text-[9px] text-right ${
                      isMine
                        ? "opacity-70"
                        : "text-muted-foreground"
                    }`}
                  >
                    {new Date(m.created_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input or Closed Notice */}
      {isClosed ? (
        <div className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/70 text-[11px] text-muted-foreground font-medium flex items-center gap-2">
          <Lock size={13} className="shrink-0" />
          Chat otomatis ditutup karena tiket sudah berstatus {ticketStatus}.
        </div>
      ) : (
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Tulis balasan chat tiket..."
            className="flex-1 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 text-xs focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <Send size={13} /> Kirim
          </button>
        </form>
      )}
    </div>
  );
}
