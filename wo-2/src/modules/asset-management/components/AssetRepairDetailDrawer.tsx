"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Wrench,
  HardDrive,
  Cpu,
  Clock,
  CheckCircle2,
  User,
  Building2,
  Save,
} from "lucide-react";
import type {
  AssetRepairTicket,
  RepairStatus,
  UserRolePermission,
} from "../types/asset";
import { repairStatuses } from "../schemas/asset-inventory.schema";
import {
  updateRepairInDb,
  type UpdateRepairDbPayload,
} from "../services/asset-db.service";

interface AssetRepairDetailDrawerProps {
  ticket: AssetRepairTicket | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: (updated: AssetRepairTicket) => void;
  userRole: UserRolePermission;
  actorName?: string;
}

export function AssetRepairDetailDrawer({
  ticket,
  isOpen,
  onClose,
  onUpdated,
  userRole,
  actorName = "Admin IT",
}: AssetRepairDetailDrawerProps) {
  const [status, setStatus] = useState<RepairStatus>("Open");
  const [assignedTechnician, setAssignedTechnician] = useState("");
  const [vendorOrServiceCenter, setVendorOrServiceCenter] = useState("");
  const [diagnosisNotes, setDiagnosisNotes] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [actualCost, setActualCost] = useState<number>(0);
  const [timelineNote, setTimelineNote] = useState("");
  const [restoreCondition, setRestoreCondition] = useState<
    "Baik" | "Rusak Ringan" | "Rusak Berat"
  >("Baik");

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setAssignedTechnician(ticket.assignedTechnician || "");
      setVendorOrServiceCenter(ticket.vendorOrServiceCenter || "");
      setDiagnosisNotes(ticket.diagnosisNotes || "");
      setResolutionNotes(ticket.resolutionNotes || "");
      setActualCost(ticket.actualCost || ticket.estimatedCost || 0);
      setTimelineNote("");
      setRestoreCondition("Baik");
    }
  }, [ticket]);

  if (!isOpen || !ticket) return null;

  const canManage = userRole === "head_it" || userRole === "it_support";

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);

  const [isSaving, setIsSaving] = useState(false);

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const payload: UpdateRepairDbPayload = {
        status,
        assignedTechnician,
        vendorOrServiceCenter,
        diagnosisNotes,
        resolutionNotes,
        actualCost: Number(actualCost) || 0,
        note:
          timelineNote.trim() ||
          `Update progres perbaikan ke status "${status}"`,
        actor: actorName,
        restoreAssetCondition: restoreCondition,
      };
      const updated = await updateRepairInDb(ticket, payload);
      onUpdated(updated);
      setTimelineNote("");
    } catch (err: any) {
      alert("Gagal menyimpan update perbaikan ke database: " + (err?.message || err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl h-full bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/80 dark:bg-zinc-800/40">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                {ticket.ticketNumber}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  ticket.repairCategory === "Hardware"
                    ? "bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300"
                    : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                }`}
              >
                {ticket.repairCategory === "Hardware" ? (
                  <HardDrive size={12} />
                ) : (
                  <Cpu size={12} />
                )}
                {ticket.repairCategory}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                {ticket.status}
              </span>
            </div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50 mt-1.5">
              {ticket.issueTitle}
            </h2>
            <p className="text-xs text-muted-foreground">
              [{ticket.assetTag}] {ticket.assetName} • {ticket.issueType}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-zinc-200/60 dark:hover:bg-zinc-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Summary Info */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800">
              <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1 mb-1">
                <User size={12} /> Pelapor
              </div>
              <div className="font-bold text-zinc-900 dark:text-zinc-100">
                {ticket.reportedBy}
              </div>
              <div className="text-[10px] text-muted-foreground">
                Prioritas: <strong>{ticket.priority}</strong>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800">
              <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1 mb-1">
                <Wrench size={12} /> Teknisi
              </div>
              <div className="font-bold text-zinc-900 dark:text-zinc-100">
                {ticket.assignedTechnician || "Belum ditugaskan"}
              </div>
              <div className="text-[10px] text-muted-foreground truncate">
                {ticket.vendorOrServiceCenter || "Internal IT"}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800">
              <div className="text-[10px] font-semibold text-muted-foreground flex items-center gap-1 mb-1">
                <Building2 size={12} /> Biaya Perbaikan
              </div>
              <div className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatRupiah(ticket.actualCost || ticket.estimatedCost || 0)}
              </div>
              <div className="text-[10px] text-muted-foreground">
                {ticket.actualCost ? "Biaya Aktual" : "Estimasi"}
              </div>
            </div>
          </div>

          {/* Issue Description */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/60 dark:border-zinc-800 space-y-2">
            <h3 className="font-bold uppercase tracking-wider text-[11px] text-muted-foreground">
              Deskripsi Kendala
            </h3>
            <p className="text-zinc-800 dark:text-zinc-200 leading-relaxed">
              {ticket.issueDescription}
            </p>
            {ticket.diagnosisNotes && (
              <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700">
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  Hasil Diagnosa:{" "}
                </span>
                <span>{ticket.diagnosisNotes}</span>
              </div>
            )}
            {ticket.resolutionNotes && (
              <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-700">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Solusi / Tindakan:{" "}
                </span>
                <span>{ticket.resolutionNotes}</span>
              </div>
            )}
          </div>

          {/* Admin Update Form */}
          {canManage && (
            <form
              onSubmit={handleSaveUpdate}
              className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3"
            >
              <h3 className="font-bold uppercase tracking-wider text-[11px] text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Wrench size={13} className="text-amber-500" />
                Update Progres & Track Perbaikan
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">
                    Status Perbaikan
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RepairStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 font-bold"
                  >
                    {repairStatuses.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">
                    Biaya Aktual (IDR)
                  </label>
                  <input
                    type="number"
                    value={actualCost}
                    onChange={(e) => setActualCost(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">
                    Teknisi Penanggung Jawab
                  </label>
                  <input
                    value={assignedTechnician}
                    onChange={(e) => setAssignedTechnician(e.target.value)}
                    placeholder="Nama Teknisi IT"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-muted-foreground mb-1">
                    Vendor / Service Center
                  </label>
                  <input
                    value={vendorOrServiceCenter}
                    onChange={(e) => setVendorOrServiceCenter(e.target.value)}
                    placeholder="Internal IT / Vendor Resmi"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-muted-foreground mb-1">
                  Catatan Diagnosa Teknis
                </label>
                <textarea
                  rows={2}
                  value={diagnosisNotes}
                  onChange={(e) => setDiagnosisNotes(e.target.value)}
                  placeholder="Hasil pengecekan hardware/software..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 resize-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-muted-foreground mb-1">
                  Tindakan / Solusi Perbaikan
                </label>
                <textarea
                  rows={2}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Part yang diganti, software yang diinstall/fix, hasil QC..."
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 resize-none"
                />
              </div>

              {status === "Selesai" && (
                <div>
                  <label className="block font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    Kondisi Aset Setelah Selesai Perbaikan
                  </label>
                  <select
                    value={restoreCondition}
                    onChange={(e) =>
                      setRestoreCondition(
                        e.target.value as "Baik" | "Rusak Ringan" | "Rusak Berat"
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 font-bold"
                  >
                    <option value="Baik">Baik (Normal kembali)</option>
                    <option value="Rusak Ringan">Rusak Ringan</option>
                    <option value="Rusak Berat">Rusak Berat</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-muted-foreground mb-1">
                  Catatan Log Timeline (Opsional)
                </label>
                <input
                  value={timelineNote}
                  onChange={(e) => setTimelineNote(e.target.value)}
                  placeholder="Contoh: Sparepart SSD NVMe sudah tiba, lanjut pemasangan & install OS"
                  className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  <Save size={14} /> {isSaving ? "Menyimpan..." : "Simpan Update Progres"}
                </button>
              </div>
            </form>
          )}

          {/* Repair Progress Timeline */}
          <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <h3 className="font-bold uppercase tracking-wider text-[11px] text-muted-foreground mb-4 flex items-center gap-1.5">
              <Clock size={13} />
              Timeline Track Perbaikan ({ticket.timeline.length})
            </h3>
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-200 dark:before:bg-zinc-800">
              {ticket.timeline.map((step, index) => {
                const isLast = index === ticket.timeline.length - 1;
                return (
                  <div key={step.id} className="relative">
                    <div
                      className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        step.status === "Selesai"
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : isLast
                          ? "bg-amber-500 border-amber-500 text-white"
                          : "bg-white dark:bg-zinc-900 border-zinc-400"
                      }`}
                    >
                      {step.status === "Selesai" && <CheckCircle2 size={10} />}
                    </div>
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/60 dark:border-zinc-800">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">
                          {step.status}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground">
                          {new Date(step.timestamp).toLocaleString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-zinc-700 dark:text-zinc-300">
                        {step.note}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Oleh: <strong>{step.actor}</strong>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
