import { supabase } from "@/lib/supabase";
import type {
  Asset,
  AssetCategory,
  AssetCondition,
  AssetMetrics,
  AssetRepairTicket,
  AssetStatus,
  AuditTrailEntry,
  PurchasePriceRange,
  RepairCategory,
  RepairMetrics,
  RepairPriority,
  RepairStatus,
  RepairTimelineEntry,
} from "../types/asset";
import {
  deriveBrandFromBrandModel,
  derivePriceRangeFromValue,
  derivePurchaseYear,
  type AssetFormValues,
  type RepairTicketFormValues,
} from "../schemas/asset-inventory.schema";

// ============================================================================
// Row Mappers (PostgreSQL snake_case <-> TypeScript camelCase)
// ============================================================================

function mapAssetRow(row: any): Asset {
  const acquisitionValue = Number(row.acquisition_value ?? 0);
  const acquisitionDate = row.acquisition_date || "";
  const brandModel = row.brand_model || "";

  return {
    id: row.id,
    assetTag: row.asset_tag,
    name: row.name,
    category: (row.category || "Lainnya") as AssetCategory,
    serialNumber: row.serial_number || "",
    brand: row.brand || deriveBrandFromBrandModel(brandModel),
    brandModel,
    specs: row.specs || "",
    location: row.location || "",
    currentPic: row.current_pic_name || "",
    currentPicRole: row.current_pic_role || "",
    currentPicEmail: row.current_pic_email || "",
    acquisitionDate,
    purchaseYear: row.purchase_year || derivePurchaseYear(acquisitionDate),
    acquisitionValue,
    purchasePriceRange: (row.purchase_price_range ||
      derivePriceRangeFromValue(acquisitionValue)) as PurchasePriceRange,
    condition: (row.condition || "Baik") as AssetCondition,
    status: (row.status || "Tersedia") as AssetStatus,
    warrantyExpiry: row.warranty_expiry || "",
    notes: row.notes || "",
    imageUrl: row.image_url || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAuditRow(row: any): AuditTrailEntry {
  return {
    id: row.id,
    assetId: row.asset_id,
    timestamp: row.timestamp || row.created_at,
    actionType: row.action_type,
    actor: row.actor_name || "System",
    actorRole: row.actor_role || "IT Asset Manager",
    description: row.description || "",
    fromPic: row.from_pic_snapshot?.name,
    toPic: row.to_pic_snapshot?.name,
    documentNumber: row.document_number || undefined,
    notes: row.changes_diff?.notes || undefined,
  };
}

function mapRepairRow(row: any): AssetRepairTicket {
  return {
    id: row.id,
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
    completedAt: row.completed_at || undefined,
    timeline: Array.isArray(row.timeline)
      ? (row.timeline as RepairTimelineEntry[])
      : [],
    updatedAt: row.updated_at || row.created_at,
  };
}

// ============================================================================
// Pure Metric Helpers
// ============================================================================

export function computeAssetMetrics(
  assets: Asset[],
  pendingSignature = 0
): AssetMetrics {
  return {
    total: assets.length,
    active: assets.filter((a) => a.status === "Aktif").length,
    inRepair: assets.filter((a) => a.status === "Dalam Perbaikan").length,
    retiredOrAvailable: assets.filter(
      (a) => a.status === "Afkir" || a.status === "Tersedia"
    ).length,
    pendingSignature,
  };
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
      ["Diagnosa", "Menunggu Part", "Dalam Perbaikan", "Testing / QC"].includes(
        r.status
      )
    ).length,
    completed: repairs.filter((r) => r.status === "Selesai").length,
    hardwareCount: repairs.filter((r) => r.repairCategory === "Hardware").length,
    softwareCount: repairs.filter((r) => r.repairCategory === "Software").length,
    totalRepairCost: repairs.reduce(
      (sum, r) => sum + (r.actualCost || r.estimatedCost || 0),
      0
    ),
  };
}

// ============================================================================
// Assets CRUD (Supabase public.assets + public.asset_audit_logs)
// ============================================================================

export async function fetchAssetsFromDb(): Promise<Asset[]> {
  const { data, error } = await supabase
    .from("assets")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data || []).map(mapAssetRow);
}

export async function fetchAssetAuditTrailFromDb(
  assetId: string
): Promise<AuditTrailEntry[]> {
  const { data, error } = await supabase
    .from("asset_audit_logs")
    .select("*")
    .eq("asset_id", assetId)
    .order("timestamp", { ascending: false });

  if (error) throw error;
  return (data || []).map(mapAuditRow);
}

async function insertAuditLog(params: {
  assetId: string;
  actionType: string;
  actorName: string;
  actorRole?: string;
  description: string;
  notes?: string;
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  await supabase.from("asset_audit_logs").insert([
    {
      asset_id: params.assetId,
      action_type: params.actionType,
      actor_id: user?.id || null,
      actor_name: params.actorName,
      actor_role: params.actorRole || "IT Asset Manager",
      description: params.description,
      changes_diff: params.notes ? { notes: params.notes } : null,
    },
  ]);
}

export async function createAssetInDb(
  values: AssetFormValues,
  actorName = "Admin IT"
): Promise<Asset> {
  const acquisitionValue = Number(values.acquisitionValue || 0);
  const purchaseYear =
    Number(values.purchaseYear) || derivePurchaseYear(values.acquisitionDate);
  const purchasePriceRange =
    values.purchasePriceRange || derivePriceRangeFromValue(acquisitionValue);
  const brand =
    values.brand?.trim() || deriveBrandFromBrandModel(values.brandModel);

  const generatedTag =
    values.assetTag && values.assetTag.trim() !== ""
      ? values.assetTag.trim()
      : `AST-${new Date().getFullYear()}-${String(
          Math.floor(1000 + Math.random() * 9000)
        )}`;

  // Respect DB constraint: status='Aktif' requires current_pic_name
  const effectiveStatus =
    values.status === "Aktif" && !values.currentPic?.trim()
      ? "Tersedia"
      : values.status;

  const { data, error } = await supabase
    .from("assets")
    .insert([
      {
        asset_tag: generatedTag,
        name: values.name,
        category: values.category,
        serial_number: values.serialNumber,
        brand,
        brand_model: values.brandModel,
        specs: values.specs,
        location: values.location,
        current_pic_name: values.currentPic?.trim() || null,
        current_pic_role: values.currentPicRole?.trim() || null,
        current_pic_email: values.currentPicEmail?.trim() || null,
        acquisition_date: values.acquisitionDate,
        purchase_year: purchaseYear,
        acquisition_value: acquisitionValue,
        purchase_price_range: purchasePriceRange,
        condition: values.condition,
        status: effectiveStatus,
        warranty_expiry: values.warrantyExpiry || null,
        notes: values.notes || "",
      },
    ])
    .select()
    .single();

  if (error) throw error;

  const created = mapAssetRow(data);

  await insertAuditLog({
    assetId: created.id,
    actionType: "REGISTRATION",
    actorName,
    description: `Pendaftaran aset baru: ${created.name} (${created.assetTag})`,
    notes: created.notes,
  });

  return created;
}

export async function updateAssetInDb(
  id: string,
  values: Partial<AssetFormValues>,
  actorName = "Admin IT"
): Promise<Asset> {
  const acquisitionValue =
    values.acquisitionValue !== undefined
      ? Number(values.acquisitionValue)
      : undefined;

  // Never update asset_tag (protected by immutability trigger in DB)
  const updatePayload: Record<string, unknown> = {
    ...(values.name !== undefined && { name: values.name }),
    ...(values.category !== undefined && { category: values.category }),
    ...(values.serialNumber !== undefined && {
      serial_number: values.serialNumber,
    }),
    ...(values.brand !== undefined && { brand: values.brand }),
    ...(values.brandModel !== undefined && { brand_model: values.brandModel }),
    ...(values.specs !== undefined && { specs: values.specs }),
    ...(values.location !== undefined && { location: values.location }),
    ...(values.currentPic !== undefined && {
      current_pic_name: values.currentPic?.trim() || null,
    }),
    ...(values.currentPicRole !== undefined && {
      current_pic_role: values.currentPicRole?.trim() || null,
    }),
    ...(values.currentPicEmail !== undefined && {
      current_pic_email: values.currentPicEmail?.trim() || null,
    }),
    ...(values.acquisitionDate !== undefined && {
      acquisition_date: values.acquisitionDate,
    }),
    ...(values.purchaseYear !== undefined && {
      purchase_year: Number(values.purchaseYear),
    }),
    ...(acquisitionValue !== undefined && {
      acquisition_value: acquisitionValue,
    }),
    ...(values.purchasePriceRange !== undefined && {
      purchase_price_range: values.purchasePriceRange,
    }),
    ...(values.condition !== undefined && { condition: values.condition }),
    ...(values.status !== undefined && { status: values.status }),
    ...(values.warrantyExpiry !== undefined && {
      warranty_expiry: values.warrantyExpiry || null,
    }),
    ...(values.notes !== undefined && { notes: values.notes }),
  };

  if (values.status === "Tersedia" || values.status === "Afkir") {
    updatePayload.current_pic_id = null;
  }

  const { data, error } = await supabase
    .from("assets")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  const updated = mapAssetRow(data);

  await insertAuditLog({
    assetId: updated.id,
    actionType: values.status ? "STATUS_CHANGE" : "MAINTENANCE",
    actorName,
    description: `Pembaruan data aset ${updated.assetTag} (Status: ${updated.status}, Kondisi: ${updated.condition})`,
    notes: values.notes,
  });

  return updated;
}

export async function retireAssetInDb(
  id: string,
  reason: string,
  actorName = "Admin IT"
): Promise<Asset> {
  const { data, error } = await supabase
    .from("assets")
    .update({
      status: "Afkir",
      condition: "Rusak Berat",
      current_pic_id: null,
      notes: `Aset diafkirkan: ${reason}`,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  const retired = mapAssetRow(data);

  await insertAuditLog({
    assetId: retired.id,
    actionType: "RETIRED",
    actorName,
    description: `Aset ${retired.assetTag} diafkirkan`,
    notes: reason,
  });

  return retired;
}

// ============================================================================
// Asset Repair Ticketing & Tracking (Supabase public.asset_repairs)
// ============================================================================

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
  return (data || []).map(mapRepairRow);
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

  // Sync linked asset status for Hardware repairs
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
        existing.startedAt || (payload.status !== "Open" ? now : null),
      completed_at:
        payload.status === "Selesai" ? now : existing.completedAt || null,
      timeline: nextTimeline,
    })
    .eq("id", existing.id)
    .select()
    .single();

  if (error) throw error;
  const updated = mapRepairRow(data);

  // Auto-sync linked asset status & condition
  if (
    ["Diagnosa", "Menunggu Part", "Dalam Perbaikan", "Testing / QC"].includes(
      payload.status
    )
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
  } else if (payload.status === "Selesai") {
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
      description: `Perbaikan ${existing.ticketNumber} selesai. ${
        payload.resolutionNotes || payload.note
      }`,
    });
  }

  return updated;
}
