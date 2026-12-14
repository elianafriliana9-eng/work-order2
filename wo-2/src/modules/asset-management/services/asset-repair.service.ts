import { supabase } from "@/lib/supabase";
import type {
  Asset,
  AssetRepairTicket,
  RepairCategory,
  RepairMetrics,
  RepairPriority,
  RepairStatus,
  RepairTimelineEntry,
} from "../types/asset";
import type { RepairTicketFormValues } from "../schemas/asset-inventory.schema";
import { insertAuditLog } from "./asset-inventory.service";

export const REPAIR_WORKFLOW_STEPS = [
  { key: "Open", label: "Tiket Terbit", shortLabel: "Terbit" },
  { key: "Verifikasi", label: "Verifikasi", shortLabel: "Verifikasi" },
  { key: "Eksekusi", label: "Eksekusi", shortLabel: "Eksekusi" },
  { key: "Result", label: "Result", shortLabel: "Result" },
  { key: "Selesai", label: "Feedback & Report", shortLabel: "Feedback" },
] as const;

export function getRepairWorkflowStepIndex(
  status: RepairStatus | string
): number {
  switch (status) {
    case "Open":
      return 0;
    case "Verifikasi":
    case "Diagnosa":
      return 1;
    case "Eksekusi":
    case "Menunggu Part":
    case "Dalam Perbaikan":
    case "Testing / QC":
      return 2;
    case "Result":
      return 3;
    case "Selesai":
      return 4;
    default:
      return -1;
  }
}

export interface RepairSlaStatusInfo {
  state: "unset" | "on_track" | "warning" | "overdue" | "met" | "breached";
  label: string;
  targetFormatted?: string;
}

export function getRepairSlaStatus(
  ticket: AssetRepairTicket
): RepairSlaStatusInfo {
  if (!ticket.slaDeadline) {
    return { state: "unset", label: "SLA Belum Ditentukan" };
  }

  const targetDate = new Date(ticket.slaDeadline);
  const targetFormatted = targetDate.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (ticket.status === "Selesai") {
    const completedAt = ticket.completedAt
      ? new Date(ticket.completedAt)
      : new Date(ticket.updatedAt);
    if (completedAt.getTime() <= targetDate.getTime()) {
      return { state: "met", label: "Selesai Tepat SLA", targetFormatted };
    }
    return { state: "breached", label: "Selesai Lewat SLA", targetFormatted };
  }

  if (ticket.status === "Dibatalkan") {
    return { state: "unset", label: "Dibatalkan", targetFormatted };
  }

  const diffMs = targetDate.getTime() - Date.now();
  if (diffMs < 0) {
    return { state: "overdue", label: "Melewati SLA", targetFormatted };
  }
  if (diffMs <= 24 * 60 * 60 * 1000) {
    return { state: "warning", label: "Mendekati SLA", targetFormatted };
  }
  return { state: "on_track", label: "Dalam SLA", targetFormatted };
}

export function computeRepairMetrics(
  repairs: AssetRepairTicket[]
): RepairMetrics {
  return {
    total: repairs.length,
    open: repairs.filter((r) => r.status === "Open").length,
    inProgress: repairs.filter((r) =>
      [
        "Verifikasi",
        "Eksekusi",
        "Result",
        "Diagnosa",
        "Menunggu Part",
        "Dalam Perbaikan",
        "Testing / QC",
      ].includes(r.status)
    ).length,
    completed: repairs.filter((r) => r.status === "Selesai").length,
    hardwareCount: repairs.filter((r) => r.repairCategory === "Hardware")
      .length,
    softwareCount: repairs.filter((r) => r.repairCategory === "Software")
      .length,
    totalRepairCost: repairs.reduce(
      (sum, r) => sum + (r.actualCost || r.estimatedCost || 0),
      0
    ),
  };
}

function mapRepairRow(row: any): AssetRepairTicket {
  return {
    id: row.id,
    source: "asset_repair",
    workOrderId: row.work_order_id || undefined,
    ticketNumber: row.ticket_number,
    assetId: row.asset_id,
    assetTag: row.asset_tag,
    assetName: row.asset_name,
    assetBrand: row.asset_brand || "",
    assetCategory: row.asset_category || "",
    repairCategory: row.repair_category as RepairCategory,
    issueType: row.issue_type,
    issueTitle: row.issue_title,
    issueDescription: row.issue_description,
    priority: (row.priority || "P2") as RepairPriority,
    reportedBy: row.reported_by,
    reportedByEmail: row.reported_by_email || "",
    reportedAt: row.reported_at || row.created_at,
    assignedTechnician: row.assigned_technician || "Belum ditugaskan",
    vendorOrServiceCenter: row.vendor_or_service_center || "Internal IT Support",
    status: (row.status || "Open") as RepairStatus,
    diagnosisNotes: row.diagnosis_notes || "",
    resolutionNotes: row.resolution_notes || "",
    estimatedCost: Number(row.estimated_cost ?? 0),
    actualCost: Number(row.actual_cost ?? 0),
    slaDeadline: row.sla_deadline || undefined,
    slaHours: row.sla_hours ?? undefined,
    slaNotes: row.sla_notes || "",
    startedAt: row.started_at || undefined,
    verifiedAt: row.verified_at || undefined,
    verifiedBy: row.verified_by || "",
    resultAt: row.result_at || undefined,
    completedAt: row.completed_at || undefined,
    feedbackRating:
      row.feedback_rating !== null && row.feedback_rating !== undefined
        ? Number(row.feedback_rating)
        : undefined,
    feedbackComment: row.feedback_comment || "",
    feedbackConfirmed: Boolean(row.feedback_confirmed),
    feedbackSubmittedAt: row.feedback_submitted_at || undefined,
    headItReportedAt: row.head_it_reported_at || undefined,
    timeline: Array.isArray(row.timeline)
      ? (row.timeline as RepairTimelineEntry[])
      : [],
    updatedAt: row.updated_at || row.created_at,
  };
}

function mapWorkOrderStatusToRepairStatus(status?: string): RepairStatus {
  switch (status) {
    case "Completed":
      return "Selesai";
    case "Rejected":
      return "Dibatalkan";
    case "Execution":
    case "On Progress":
      return "Eksekusi";
    case "Verified":
      return "Verifikasi";
    case "Review":
      return "Result";
    default:
      return "Open";
  }
}

function mapRepairStatusToWorkOrderStatus(status: RepairStatus): string {
  switch (status) {
    case "Verifikasi":
    case "Diagnosa":
      return "Verified";
    case "Eksekusi":
    case "Menunggu Part":
    case "Dalam Perbaikan":
    case "Testing / QC":
      return "Execution";
    case "Result":
      return "Review";
    case "Selesai":
      return "Completed";
    case "Dibatalkan":
      return "Rejected";
    default:
      return "Open";
  }
}

function mapAssetWorkOrderToRepair(row: any): AssetRepairTicket {
  const combined = `${row.platform || ""} ${row.description || ""}`.toLowerCase();
  const isSoftware = combined.includes("software");
  const status = mapWorkOrderStatusToRepairStatus(row.status);
  const createdAt = row.created_at || new Date().toISOString();

  return {
    id: row.id,
    source: "work_order",
    workOrderId: row.id,
    ticketNumber: `AST-${String(row.id).slice(0, 6).toUpperCase()}`,
    assetId: "",
    assetTag: "UMUM",
    assetName: row.platform || "Perangkat Umum",
    assetBrand: row.brand || "Head Office",
    assetCategory: "Lainnya",
    repairCategory: isSoftware ? "Software" : "Hardware",
    issueType: row.platform || "Permintaan Aset",
    issueTitle: row.title || "Tiket Aset",
    issueDescription: row.description || row.title || "",
    priority: (row.priority || "P2") as RepairPriority,
    reportedBy: row.brand || "Pemohon Mobile",
    reportedByEmail: "",
    reportedAt: createdAt,
    assignedTechnician: "IT Support",
    vendorOrServiceCenter: "Internal IT Support",
    status,
    diagnosisNotes: "",
    resolutionNotes: row.admin_notes || "",
    estimatedCost: 0,
    actualCost: 0,
    timeline: [
      {
        id: `tl-wo-${row.id}`,
        timestamp: createdAt,
        status,
        actor: row.brand || "Pemohon",
        note: `Tiket aset dari Work Order (${row.title || ""})`,
      },
    ],
    updatedAt: row.updated_at || createdAt,
  };
}

export async function fetchRepairsFromDb(
  assetId?: string
): Promise<AssetRepairTicket[]> {
  let query = supabase
    .from("asset_repairs")
    .select("*")
    .order("reported_at", { ascending: false });

  if (assetId) {
    query = query.eq("asset_id", assetId);
  }

  const { data, error } = await query;
  if (error) throw error;
  const repairItems: AssetRepairTicket[] = (data || []).map(mapRepairRow);

  if (assetId) {
    return repairItems;
  }

  const { data: woData } = await supabase
    .from("work_orders")
    .select("*")
    .eq("category", "Asset")
    .order("created_at", { ascending: false });

  if (!woData || woData.length === 0) {
    return repairItems;
  }

  const linkedWoIds = new Set(
    repairItems.map((r) => r.workOrderId).filter(Boolean)
  );
  const existingTitles = new Set(
    repairItems.map(
      (r) => `${r.issueTitle.trim().toLowerCase()}|${r.reportedAt.slice(0, 16)}`
    )
  );

  const mergedWorkOrders = woData
    .filter((w: any) => {
      if (linkedWoIds.has(w.id)) return false;
      const sig = `${String(w.title || "").trim().toLowerCase()}|${String(
        w.created_at || ""
      ).slice(0, 16)}`;
      return !existingTitles.has(sig);
    })
    .map(mapAssetWorkOrderToRepair);

  return [...repairItems, ...mergedWorkOrders].sort(
    (a, b) => Date.parse(b.reportedAt) - Date.parse(a.reportedAt)
  );
}

export async function createRepairInDb(
  values: RepairTicketFormValues,
  assets: Asset[],
  actorName?: string
): Promise<AssetRepairTicket> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const linkedAsset = assets.find((a) => a.id === values.assetId);
  const now = new Date().toISOString();

  const initialTimeline: RepairTimelineEntry[] = [
    {
      id: `tl-${Date.now()}`,
      timestamp: now,
      status: "Open",
      actor: actorName || values.reportedBy,
      note: `Tiket perbaikan ${values.repairCategory} dibuat (${values.issueType}): ${values.issueTitle}`,
    },
  ];

  const { data, error } = await supabase
    .from("asset_repairs")
    .insert([
      {
        asset_id: values.assetId,
        asset_tag: linkedAsset?.assetTag || "AST-UNKNOWN",
        asset_name: linkedAsset?.name || "Aset",
        asset_brand: linkedAsset?.brand || "",
        asset_category: linkedAsset?.category || "",
        repair_category: values.repairCategory,
        issue_type: values.issueType,
        issue_title: values.issueTitle,
        issue_description: values.issueDescription,
        priority: values.priority,
        reported_by_id: user?.id || null,
        reported_by: values.reportedBy,
        reported_by_email: values.reportedByEmail || user?.email || "",
        assigned_technician: values.assignedTechnician || "Belum ditugaskan",
        vendor_or_service_center:
          values.vendorOrServiceCenter || "Internal IT Support",
        status: "Open",
        estimated_cost: Number(values.estimatedCost || 0),
        actual_cost: 0,
        timeline: initialTimeline,
      },
    ])
    .select()
    .single();

  if (error) throw error;
  const created = mapRepairRow(data);

  if (linkedAsset && values.repairCategory === "Hardware") {
    await supabase
      .from("assets")
      .update({
        status: "Dalam Perbaikan",
        condition: "Dalam Perbaikan",
      })
      .eq("id", linkedAsset.id);

    await insertAuditLog({
      assetId: linkedAsset.id,
      actionType: "MAINTENANCE",
      actorName: actorName || values.reportedBy,
      actorRole: "IT Asset Support",
      description: `Tiket perbaikan ${created.ticketNumber} (${values.repairCategory} - ${values.issueType}) dibuka.`,
    });
  }

  return created;
}

export interface UpdateRepairDbPayload {
  status: RepairStatus;
  assignedTechnician?: string;
  vendorOrServiceCenter?: string;
  diagnosisNotes?: string;
  resolutionNotes?: string;
  estimatedCost?: number;
  actualCost?: number;
  slaDeadline?: string | null;
  slaHours?: number | null;
  slaNotes?: string;
  note: string;
  actor: string;
  restoreAssetCondition?: "Baik" | "Rusak Ringan" | "Rusak Berat";
}

export async function updateRepairInDb(
  existing: AssetRepairTicket,
  payload: UpdateRepairDbPayload
): Promise<AssetRepairTicket> {
  const now = new Date().toISOString();

  if (existing.source === "work_order") {
    const woStatus = mapRepairStatusToWorkOrderStatus(payload.status);
    const { data: woData, error: woErr } = await supabase
      .from("work_orders")
      .update({
        status: woStatus,
        admin_notes:
          payload.resolutionNotes ||
          payload.diagnosisNotes ||
          payload.note ||
          null,
      })
      .eq("id", existing.id)
      .select()
      .single();

    if (woErr) throw woErr;
    return mapAssetWorkOrderToRepair(woData);
  }

  const nextTimeline: RepairTimelineEntry[] = [
    ...existing.timeline,
    {
      id: `tl-${Date.now()}`,
      timestamp: now,
      status: payload.status,
      actor: payload.actor,
      note: payload.note || `Status diperbarui ke ${payload.status}`,
    },
  ];

  const { data, error } = await supabase
    .from("asset_repairs")
    .update({
      status: payload.status,
      assigned_technician:
        payload.assignedTechnician ?? existing.assignedTechnician,
      vendor_or_service_center:
        payload.vendorOrServiceCenter ?? existing.vendorOrServiceCenter,
      diagnosis_notes: payload.diagnosisNotes ?? existing.diagnosisNotes,
      resolution_notes: payload.resolutionNotes ?? existing.resolutionNotes,
      estimated_cost: payload.estimatedCost ?? existing.estimatedCost ?? 0,
      actual_cost: payload.actualCost ?? existing.actualCost ?? 0,
      sla_deadline:
        payload.slaDeadline !== undefined
          ? payload.slaDeadline || null
          : existing.slaDeadline || null,
      sla_hours:
        payload.slaHours !== undefined
          ? payload.slaHours
          : existing.slaHours ?? null,
      sla_notes: payload.slaNotes ?? existing.slaNotes ?? "",
      started_at:
        existing.startedAt ||
        (["Eksekusi", "Dalam Perbaikan", "Testing / QC"].includes(
          payload.status
        )
          ? now
          : null),
      verified_at:
        existing.verifiedAt || (payload.status === "Verifikasi" ? now : null),
      verified_by:
        existing.verifiedBy ||
        (payload.status === "Verifikasi" ? payload.actor : ""),
      result_at: payload.status === "Result" ? now : existing.resultAt || null,
      completed_at:
        payload.status === "Selesai" ? now : existing.completedAt || null,
      head_it_reported_at:
        payload.status === "Selesai"
          ? existing.headItReportedAt || now
          : existing.headItReportedAt || null,
      timeline: nextTimeline,
    })
    .eq("id", existing.id)
    .select()
    .single();

  if (error) throw error;
  const updated = mapRepairRow(data);

  if (existing.workOrderId) {
    await supabase
      .from("work_orders")
      .update({
        status: mapRepairStatusToWorkOrderStatus(payload.status),
      })
      .eq("id", existing.workOrderId);
  }

  if (existing.assetId) {
    if (
      [
        "Verifikasi",
        "Eksekusi",
        "Diagnosa",
        "Menunggu Part",
        "Dalam Perbaikan",
        "Testing / QC",
      ].includes(payload.status)
    ) {
      await supabase
        .from("assets")
        .update({ status: "Dalam Perbaikan", condition: "Dalam Perbaikan" })
        .eq("id", existing.assetId);

      await insertAuditLog({
        assetId: existing.assetId,
        actionType: "MAINTENANCE",
        actorName: payload.actor,
        actorRole: "IT Asset Support",
        description: `Perbaikan ${existing.ticketNumber} (${existing.repairCategory}) berstatus ${payload.status}.`,
      });
    } else if (payload.status === "Result" || payload.status === "Selesai") {
      await supabase
        .from("assets")
        .update({
          status: "Aktif",
          condition: payload.restoreAssetCondition || "Baik",
        })
        .eq("id", existing.assetId);

      await insertAuditLog({
        assetId: existing.assetId,
        actionType: "REPAIR_COMPLETED",
        actorName: payload.actor,
        actorRole: "IT Asset Support",
        description:
          payload.status === "Result"
            ? `Perbaikan ${existing.ticketNumber} memasuki tahap Result — menunggu feedback ticket user.`
            : `Perbaikan ${existing.ticketNumber} selesai. ${
                payload.resolutionNotes || payload.note
              }`,
      });
    }
  }

  return updated;
}

export interface SubmitRepairFeedbackPayload {
  rating: number;
  comment?: string;
  confirmed: boolean;
}

export async function submitRepairFeedbackInDb(
  repairId: string,
  payload: SubmitRepairFeedbackPayload
): Promise<AssetRepairTicket> {
  const { error: rpcError } = await supabase.rpc("submit_repair_feedback", {
    p_repair_id: repairId,
    p_rating: payload.rating,
    p_comment: payload.comment?.trim() || "",
    p_confirmed: payload.confirmed,
  });

  if (rpcError) throw rpcError;

  const { data, error } = await supabase
    .from("asset_repairs")
    .select("*")
    .eq("id", repairId)
    .single();

  if (error) throw error;
  return mapRepairRow(data);
}
