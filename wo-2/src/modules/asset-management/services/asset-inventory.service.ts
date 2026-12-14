import { supabase } from "@/lib/supabase";
import type {
  Asset,
  AssetCategory,
  AssetCondition,
  AssetMetrics,
  AssetStatus,
  AuditTrailEntry,
  PurchasePriceRange,
} from "../types/asset";
import {
  deriveBrandFromBrandModel,
  derivePriceRangeFromValue,
  derivePurchaseYear,
  type AssetFormValues,
} from "../schemas/asset-inventory.schema";

export function mapAssetRow(row: any): Asset {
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

export async function insertAuditLog(params: {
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
