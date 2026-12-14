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
  Star,
  Send,
  RotateCcw,
  FileCheck2,
} from "lucide-react";
import type {
  AssetRepairTicket,
  RepairStatus,
  UserRolePermission,
} from "../types/asset";
import { repairStatuses } from "../schemas/asset-inventory.schema";
import {
  REPAIR_WORKFLOW_STEPS,
  getRepairSlaStatus,
  getRepairWorkflowStepIndex,
  submitRepairFeedbackInDb,
  updateRepairInDb,
  type UpdateRepairDbPayload,
} from "../services/asset-db.service";
import { AssetRepairChatPanel } from "./AssetRepairChatPanel";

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
  const [slaDeadlineInput, setSlaDeadlineInput] = useState<string>("");
  const [slaHours, setSlaHours] = useState<number | "">("");
  const [slaNotes, setSlaNotes] = useState<string>("");
  const [timelineNote, setTimelineNote] = useState("");
  const [restoreCondition, setRestoreCondition] = useState<
    "Baik" | "Rusak Ringan" | "Rusak Berat"
  >("Baik");
  const [isSaving, setIsSaving] = useState(false);

  // User Feedback Ticket state
  const [fbRating, setFbRating] = useState<number>(5);
  const [fbComment, setFbComment] = useState<string>("");
  const [fbConfirmed, setFbConfirmed] = useState<boolean>(true);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  const toDatetimeLocal = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60_000);
    return local.toISOString().slice(0, 16);
  };

  useEffect(() => {
    if (ticket) {
      setStatus(ticket.status);
      setAssignedTechnician(ticket.assignedTechnician || "");
      setVendorOrServiceCenter(ticket.vendorOrServiceCenter || "");
      setDiagnosisNotes(ticket.diagnosisNotes || "");
      setResolutionNotes(ticket.resolutionNotes || "");
      setActualCost(ticket.actualCost || ticket.estimatedCost || 0);
      setSlaDeadlineInput(toDatetimeLocal(ticket.slaDeadline));
      setSlaHours(ticket.slaHours ?? "");
      setSlaNotes(ticket.slaNotes || "");
      setTimelineNote("");
      setRestoreCondition("Baik");
      setFbRating(ticket.feedbackRating || 5);
      setFbComment(ticket.feedbackComment || "");
      setFbConfirmed(true);
    }
  }, [ticket]);

  const applySlaPresetHours = (hours: number) => {
    const target = new Date(Date.now() + hours * 60 * 60 * 1000);
    setSlaHours(hours);
    setSlaDeadlineInput(toDatetimeLocal(target.toISOString()));
  };

  if (!isOpen || !ticket) return null;

  const canManage = userRole === "head_it" || userRole === "it_support";

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);

  const currentStepIdx = getRepairWorkflowStepIndex(ticket.status);

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSubmittingFeedback(true);
      const updated = await submitRepairFeedbackInDb(ticket.id, {
        rating: fbRating,
        comment: fbComment,
        confirmed: fbConfirmed,
      });
      onUpdated(updated);
    } catch (err: any) {
      alert("Gagal mengirim feedback ticket: " + (err?.message || err));
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const slaIso = slaDeadlineInput
        ? new Date(slaDeadlineInput).toISOString()
        : null;
      const payload: UpdateRepairDbPayload = {
        status,
        assignedTechnician,
        vendorOrServiceCenter,
        diagnosisNotes,
        resolutionNotes,
        actualCost: Number(actualCost) || 0,
        slaDeadline: slaIso,
        slaHours: slaHours === "" ? null : Number(slaHours),
        slaNotes,
        note:
          timelineNote.trim() ||
          (slaIso && slaIso !== ticket.slaDeadline
            ? `Status "${status}" • Target SLA ditetapkan ke ${new Date(
                slaIso
              ).toLocaleString("id-ID", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : `Update progres perbaikan ke status "${status}"`),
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
          {/* Visual 5-Step Tracking Stepper */}
          {ticket.status !== "Dibatalkan" && (
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
                Alur Tracking Tiket Perbaikan
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {REPAIR_WORKFLOW_STEPS.map((step, idx) => {
                  const isCompleted = currentStepIdx > idx || (currentStepIdx === 4 && idx === 4);
                  const isCurrent = currentStepIdx === idx && currentStepIdx < 4;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-black border-2 transition-colors ${
                          isCompleted
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : isCurrent
                            ? "bg-zinc-900 border-zinc-900 text-white dark:bg-zinc-100 dark:border-zinc-100 dark:text-zinc-900"
                            : "bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-400"
                        }`}
                      >
                        {isCompleted ? <CheckCircle2 size={14} /> : idx + 1}
                      </div>
                      <span
                        className={`text-[10px] leading-tight font-bold ${
                          isCompleted
                            ? "text-emerald-700 dark:text-emerald-400"
                            : isCurrent
                            ? "text-zinc-900 dark:text-zinc-100"
                            : "text-muted-foreground"
                        }`}
                      >
                        {step.shortLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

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

          {/* SLA Target Banner */}
          {(() => {
            const sla = getRepairSlaStatus(ticket);
            const tone =
              sla.state === "overdue" || sla.state === "breached"
                ? "bg-red-50 border-red-200 text-red-700 dark:bg-red-950/30 dark:border-red-900/50 dark:text-red-300"
                : sla.state === "warning"
                ? "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-300"
                : sla.state === "on_track" || sla.state === "met"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-300"
                : "bg-zinc-50 border-zinc-200 text-zinc-600 dark:bg-zinc-800/50 dark:border-zinc-700 dark:text-zinc-300";
            return (
              <div className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${tone}`}>
                <div className="flex items-center gap-2">
                  <Clock size={15} className="shrink-0" />
                  <div>
                    <div className="font-bold text-xs">{sla.label}</div>
                    <div className="text-[11px] opacity-85">
                      {sla.targetFormatted
                        ? `Target Selesai IT: ${sla.targetFormatted}${
                            ticket.slaHours ? ` (${ticket.slaHours} jam)` : ""
                          }`
                        : "Tim IT belum menetapkan target SLA untuk tiket ini."}
                    </div>
                  </div>
                </div>
                {ticket.slaNotes && (
                  <div className="text-[11px] italic opacity-90">
                    &ldquo;{ticket.slaNotes}&rdquo;
                  </div>
                )}
              </div>
            );
          })()}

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

          {/* User Feedback Ticket Form (shown when IT Support reached Result) */}
          {ticket.status === "Result" && (
            <form
              onSubmit={handleSubmitFeedback}
              className="p-4 rounded-2xl border-2 border-purple-200 dark:border-purple-900/60 bg-purple-50/50 dark:bg-purple-950/20 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-purple-800 dark:text-purple-300 flex items-center gap-1.5">
                  <Star size={14} className="fill-amber-400 text-amber-500" />
                  Feedback Ticket User
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                  Otomatis Report ke Head IT
                </span>
              </div>

              <p className="text-[11px] text-zinc-700 dark:text-zinc-300">
                IT Support telah menyelesaikan perbaikan (tahap <strong>Result</strong>). Berikan konfirmasi & penilaian Anda agar tiket selesai dan laporan otomatis dikirim ke Head IT.
              </p>

              {/* Star Rating */}
              <div className="space-y-1">
                <label className="block font-semibold text-muted-foreground">
                  Penilaian Layanan Perbaikan
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFbRating(star)}
                      className="p-1 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors"
                      title={`${star} bintang`}
                    >
                      <Star
                        size={22}
                        className={
                          star <= fbRating
                            ? "fill-amber-400 text-amber-500"
                            : "text-zinc-300 dark:text-zinc-600"
                        }
                      />
                    </button>
                  ))}
                  <span className="ml-2 font-bold text-zinc-800 dark:text-zinc-200">
                    {fbRating}/5
                  </span>
                </div>
              </div>

              {/* Confirmation Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFbConfirmed(true)}
                  className={`p-2.5 rounded-xl border text-left font-semibold transition-all flex items-center gap-2 ${
                    fbConfirmed
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-muted-foreground"
                  }`}
                >
                  <CheckCircle2 size={15} className="shrink-0" />
                  <span>Perangkat sudah normal (Selesai)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFbConfirmed(false)}
                  className={`p-2.5 rounded-xl border text-left font-semibold transition-all flex items-center gap-2 ${
                    !fbConfirmed
                      ? "bg-amber-50 border-amber-500 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-muted-foreground"
                  }`}
                >
                  <RotateCcw size={15} className="shrink-0" />
                  <span>Belum tuntas (Kembalikan ke IT)</span>
                </button>
              </div>

              {/* Comment */}
              <div>
                <label className="block font-semibold text-muted-foreground mb-1">
                  Catatan / Feedback (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={fbComment}
                  onChange={(e) => setFbComment(e.target.value)}
                  placeholder="Contoh: Laptop sudah menyala normal dan sangat cepat penanganannya."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 resize-none"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSubmittingFeedback}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold hover:bg-purple-700 disabled:opacity-50 transition-colors"
                >
                  <Send size={13} />
                  {isSubmittingFeedback
                    ? "Mengirim..."
                    : fbConfirmed
                    ? "Kirim Feedback & Selesaikan"
                    : "Kembalikan ke Eksekusi IT"}
                </button>
              </div>
            </form>
          )}

          {/* Submitted Feedback & Auto-Report Summary */}
          {ticket.feedbackSubmittedAt && (
            <div className="p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                  <FileCheck2 size={15} />
                  Feedback Ticket User
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={13}
                      className={
                        s <= (ticket.feedbackRating || 0)
                          ? "fill-amber-400 text-amber-500"
                          : "text-zinc-300 dark:text-zinc-600"
                      }
                    />
                  ))}
                  <span className="ml-1 font-bold text-zinc-900 dark:text-zinc-100">
                    {ticket.feedbackRating}/5
                  </span>
                </div>
              </div>
              {ticket.feedbackComment && (
                <p className="text-zinc-700 dark:text-zinc-300 italic">
                  &ldquo;{ticket.feedbackComment}&rdquo;
                </p>
              )}
              {ticket.headItReportedAt && (
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 pt-1">
                  <CheckCircle2 size={13} />
                  Report otomatis terkirim ke Head IT pada{" "}
                  {new Date(ticket.headItReportedAt).toLocaleString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              )}
            </div>
          )}

          {/* Admin Update Form */}
          {canManage && (
            <form
              onSubmit={handleSaveUpdate}
              className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3"
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="font-bold uppercase tracking-wider text-[11px] text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Wrench size={13} className="text-amber-500" />
                  Update Progres IT Support
                </h3>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(["Verifikasi", "Eksekusi", "Result"] as RepairStatus[]).map(
                    (stage) => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setStatus(stage)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                          status === stage
                            ? "bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100"
                            : "bg-zinc-50 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100"
                        }`}
                      >
                        {stage}
                      </button>
                    )
                  )}
                </div>
              </div>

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

              {/* Penentuan SLA oleh Tim IT */}
              <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/50 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                    <Clock size={13} /> Penentuan Target SLA (Oleh Tim IT)
                  </label>
                  <div className="flex items-center gap-1 flex-wrap">
                    {[
                      { label: "4 Jam", hours: 4 },
                      { label: "24 Jam", hours: 24 },
                      { label: "3 Hari", hours: 72 },
                      { label: "7 Hari", hours: 168 },
                    ].map((preset) => (
                      <button
                        key={preset.hours}
                        type="button"
                        onClick={() => applySlaPresetHours(preset.hours)}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold bg-white dark:bg-zinc-900 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
                      >
                        +{preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Target Selesai SLA
                    </label>
                    <input
                      type="datetime-local"
                      value={slaDeadlineInput}
                      onChange={(e) => setSlaDeadlineInput(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Catatan SLA (Opsional)
                    </label>
                    <input
                      value={slaNotes}
                      onChange={(e) => setSlaNotes(e.target.value)}
                      placeholder="Mis: Menunggu pengiriman sparepart vendor 3 hari"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700"
                    />
                  </div>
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

              {(status === "Result" || status === "Selesai") && (
                <div>
                  <label className="block font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    Kondisi Aset Setelah Perbaikan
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

          {/* In-App Ticket Chat (Real-time Mobile <-> Web, auto-closes when Selesai/Dibatalkan) */}
          <AssetRepairChatPanel
            repairId={ticket.id}
            ticketSource={
              ticket.source === "work_order" ? "work_order" : "asset_repair"
            }
            ticketStatus={ticket.status}
            userRole={userRole}
            actorName={actorName}
          />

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
