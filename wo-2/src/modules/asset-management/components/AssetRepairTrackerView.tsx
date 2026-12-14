"use client";

import React, { useMemo, useState } from "react";
import {
  Wrench,
  HardDrive,
  Cpu,
  PlusCircle,
  Search,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Eye,
} from "lucide-react";
import type {
  AssetRepairTicket,
  RepairMetrics,
  UserRolePermission,
} from "../types/asset";
import { repairStatuses } from "../schemas/asset-inventory.schema";
import { getRepairSlaStatus } from "../services/asset-db.service";

interface AssetRepairTrackerViewProps {
  repairs: AssetRepairTicket[];
  metrics: RepairMetrics;
  onCreateNew?: () => void;
  onSelectTicket: (ticket: AssetRepairTicket) => void;
  userRole: UserRolePermission;
}

export function AssetRepairTrackerView({
  repairs,
  metrics,
  onCreateNew,
  onSelectTicket,
}: AssetRepairTrackerViewProps) {
  const [categoryTab, setCategoryTab] = useState<"all" | "Hardware" | "Software">("all");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return repairs.filter((r) => {
      const matchCat = categoryTab === "all" || r.repairCategory === categoryTab;
      const matchStatus = !statusFilter || r.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        r.ticketNumber.toLowerCase().includes(q) ||
        r.assetTag.toLowerCase().includes(q) ||
        r.assetName.toLowerCase().includes(q) ||
        r.issueTitle.toLowerCase().includes(q) ||
        r.reportedBy.toLowerCase().includes(q);
      return matchCat && matchStatus && matchSearch;
    });
  }, [repairs, categoryTab, statusFilter, search]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Selesai":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";
      case "Result":
        return "bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300";
      case "Eksekusi":
      case "Dalam Perbaikan":
      case "Testing / QC":
        return "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300";
      case "Verifikasi":
      case "Diagnosa":
      case "Menunggu Part":
        return "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300";
      case "Dibatalkan":
        return "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400";
      default:
        return "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300";
    }
  };

  return (
    <div className="space-y-5">
      {/* Repair KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: "Total Tiket",
            value: metrics.total,
            icon: Wrench,
            color: "text-zinc-700 dark:text-zinc-200",
          },
          {
            label: "Hardware",
            value: metrics.hardwareCount,
            icon: HardDrive,
            color: "text-orange-600 dark:text-orange-400",
          },
          {
            label: "Software",
            value: metrics.softwareCount,
            icon: Cpu,
            color: "text-blue-600 dark:text-blue-400",
          },
          {
            label: "Sedang Diproses",
            value: metrics.open + metrics.inProgress,
            icon: Clock,
            color: "text-amber-600 dark:text-amber-400",
          },
          {
            label: "Selesai",
            value: metrics.completed,
            icon: CheckCircle2,
            color: "text-emerald-600 dark:text-emerald-400",
          },
          {
            label: "Total Biaya",
            value: formatRupiah(metrics.totalRepairCost),
            icon: AlertTriangle,
            color: "text-violet-600 dark:text-violet-400",
            isSmall: true,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-muted-foreground">
                {card.label}
              </span>
              <card.icon size={15} className={card.color} />
            </div>
            <div
              className={`${
                card.isSmall ? "text-sm" : "text-2xl"
              } font-black tracking-tight text-zinc-900 dark:text-zinc-50`}
            >
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(["all", "Hardware", "Software"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setCategoryTab(tab)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                  categoryTab === tab
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 border-transparent"
                    : "bg-zinc-50 dark:bg-zinc-800/60 text-muted-foreground border-zinc-200 dark:border-zinc-700 hover:text-foreground"
                }`}
              >
                {tab === "Hardware" && <HardDrive size={13} />}
                {tab === "Software" && <Cpu size={13} />}
                {tab === "all" ? "Semua Perbaikan" : `Perbaikan ${tab}`}
              </button>
            ))}
          </div>

          {onCreateNew && (
            <button
              onClick={onCreateNew}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors shadow-xs"
            >
              <PlusCircle size={15} />
              Buat Tiket Perbaikan
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="relative sm:col-span-2">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor tiket (RPR-...), tag aset, nama aset, kendala, atau pelapor..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:focus:ring-zinc-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 font-medium"
          >
            <option value="">Semua Status Progres</option>
            {repairStatuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Repair Tickets Table */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted-foreground">
            Belum ada tiket perbaikan yang sesuai filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  <th className="py-3 px-4">Tiket & Kategori</th>
                  <th className="py-3 px-4">Aset & Kendala</th>
                  <th className="py-3 px-4 hidden md:table-cell">Pelapor & Teknisi</th>
                  <th className="py-3 px-4 hidden lg:table-cell">Target SLA (IT)</th>
                  <th className="py-3 px-4">Status Track</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {filtered.map((ticket) => (
                  <tr
                    key={ticket.id}
                    onClick={() => onSelectTicket(ticket)}
                    className="hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                        {ticket.ticketNumber}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ticket.repairCategory === "Hardware"
                              ? "bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300"
                              : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                          }`}
                        >
                          {ticket.repairCategory === "Hardware" ? (
                            <HardDrive size={10} />
                          ) : (
                            <Cpu size={10} />
                          )}
                          {ticket.repairCategory}
                        </span>
                        <span className="text-[10px] font-bold text-red-600 dark:text-red-400">
                          {ticket.priority}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                        {ticket.issueTitle}
                      </div>
                      <div className="text-[11px] text-muted-foreground line-clamp-1">
                        <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                          {ticket.assetTag}
                        </span>{" "}
                        • {ticket.assetName} ({ticket.issueType})
                      </div>
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell">
                      <div className="font-medium text-zinc-900 dark:text-zinc-100">
                        {ticket.reportedBy}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Teknisi: {ticket.assignedTechnician || "Belum ditugaskan"}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 hidden lg:table-cell whitespace-nowrap">
                      {(() => {
                        const sla = getRepairSlaStatus(ticket);
                        const cls =
                          sla.state === "overdue" || sla.state === "breached"
                            ? "text-red-600 dark:text-red-400"
                            : sla.state === "warning"
                            ? "text-amber-600 dark:text-amber-400"
                            : sla.state === "on_track" || sla.state === "met"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground";
                        return (
                          <div>
                            <div className={`font-bold text-[11px] ${cls}`}>
                              {sla.label}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {sla.targetFormatted || "Klik Track untuk set SLA"}
                            </div>
                          </div>
                        );
                      })()}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold ${getStatusBadge(
                          ticket.status
                        )}`}
                      >
                        {ticket.status}
                      </span>
                      <div className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
                        <span>{ticket.timeline.length} log progres</span>
                        {ticket.feedbackRating ? (
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            · ★ {ticket.feedbackRating}/5
                          </span>
                        ) : ticket.status === "Result" ? (
                          <span className="font-bold text-purple-600 dark:text-purple-400">
                            · Menunggu Feedback
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTicket(ticket);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 font-semibold text-zinc-800 dark:text-zinc-200 transition-colors"
                      >
                        <Eye size={13} /> Track
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
