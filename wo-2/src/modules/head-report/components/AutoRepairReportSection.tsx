"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Star, Wrench } from "lucide-react";
import type { AutoRepairReportItem } from "../types/head-report.types";
import { formatDate } from "../utils/complexity-engine";

interface AutoRepairReportSectionProps {
  repairReports: AutoRepairReportItem[];
}

export function AutoRepairReportSection({
  repairReports,
}: AutoRepairReportSectionProps) {
  const stats = useMemo(() => {
    const total = repairReports.length;
    const rated = repairReports.filter(
      (r) => typeof r.feedback_rating === "number" && r.feedback_rating > 0
    );
    const avgRating =
      rated.length > 0
        ? (
            rated.reduce((s, r) => s + (r.feedback_rating || 0), 0) /
            rated.length
          ).toFixed(1)
        : "—";
    const withSla = repairReports.filter((r) => r.sla_deadline && r.completed_at);
    const slaMet = withSla.filter(
      (r) =>
        new Date(r.completed_at!).getTime() <=
        new Date(r.sla_deadline!).getTime()
    ).length;
    const slaPct =
      withSla.length > 0 ? Math.round((slaMet / withSla.length) * 100) : null;
    const totalCost = repairReports.reduce(
      (s, r) => s + Number(r.actual_cost || r.estimated_cost || 0),
      0
    );
    return { total, ratedCount: rated.length, avgRating, slaPct, totalCost };
  }, [repairReports]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.75 }}
      className="mt-8 p-6 bg-white dark:bg-zinc-900 rounded-2xl border border-border shadow-sm space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
            <Wrench size={20} />
          </div>
          <div>
            <h2 className="text-base font-black tracking-tight">
              Report Otomatis Perbaikan Aset (IT Support)
            </h2>
            <p className="text-xs text-muted-foreground">
              Masuk otomatis setelah IT Support menyelesaikan tahap Result dan
              User mengirimkan Feedback Ticket.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
          <CheckCircle2 size={13} /> {stats.total} Tiket Tereport
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-border">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Total Perbaikan Selesai
          </div>
          <div className="text-xl font-black mt-1">{stats.total}</div>
        </div>
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-border">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Rata-rata Feedback User
          </div>
          <div className="text-xl font-black mt-1 flex items-center gap-1.5">
            <Star size={16} className="fill-amber-400 text-amber-500" />
            <span>{stats.avgRating}</span>
            <span className="text-xs font-medium text-muted-foreground">
              ({stats.ratedCount} ulasan)
            </span>
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-border">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Kepatuhan SLA
          </div>
          <div className="text-xl font-black mt-1">
            {stats.slaPct !== null ? `${stats.slaPct}%` : "—"}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-border">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Total Biaya Perbaikan
          </div>
          <div className="text-xl font-black mt-1 text-emerald-600 dark:text-emerald-400">
            {formatRupiah(stats.totalCost)}
          </div>
        </div>
      </div>

      {repairReports.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
          Belum ada report otomatis perbaikan aset yang masuk.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/70 border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                <th className="py-2.5 px-3 font-bold">Tiket & Aset</th>
                <th className="py-2.5 px-3 font-bold">Pelapor / Teknisi</th>
                <th className="py-2.5 px-3 font-bold">Result / Solusi</th>
                <th className="py-2.5 px-3 font-bold">Feedback User</th>
                <th className="py-2.5 px-3 font-bold text-right">
                  Biaya & Waktu Report
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {repairReports.map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                >
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-[11px]">
                        {r.ticket_number}
                      </span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">
                        {r.repair_category}
                      </span>
                    </div>
                    <div className="font-semibold text-foreground mt-0.5">
                      {r.issue_title}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      [{r.asset_tag}] {r.asset_name}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium">{r.reported_by}</div>
                    <div className="text-[11px] text-muted-foreground">
                      IT: {r.assigned_technician || "IT Support"}
                    </div>
                  </td>
                  <td className="py-3 px-3 max-w-xs">
                    <p className="line-clamp-2 text-zinc-700 dark:text-zinc-300">
                      {r.resolution_notes || "Perbaikan selesai."}
                    </p>
                  </td>
                  <td className="py-3 px-3 max-w-xs">
                    {r.feedback_rating ? (
                      <div>
                        <div className="font-bold text-amber-600 dark:text-amber-400">
                          ★ {r.feedback_rating}/5
                        </div>
                        {r.feedback_comment && (
                          <p className="text-[11px] text-muted-foreground italic line-clamp-2">
                            &ldquo;{r.feedback_comment}&rdquo;
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">
                        Belum ada ulasan
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="font-bold text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(Number(r.actual_cost || r.estimated_cost || 0))}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {r.head_it_reported_at
                        ? formatDate(r.head_it_reported_at)
                        : r.completed_at
                        ? formatDate(r.completed_at)
                        : "—"}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}
