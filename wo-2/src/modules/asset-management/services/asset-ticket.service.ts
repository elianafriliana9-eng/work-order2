import { supabase } from "@/lib/supabase";
import {
  submitWorkOrderTicket,
  WORK_ORDER_CATEGORIES,
  type BaseWorkOrder,
  type WorkOrderPriority,
} from "@/modules/shared";
import type { AssetTicketFormValues } from "../schemas/asset-ticket.schema";
import {
  createRepairInDb,
  fetchAssetsFromDb,
} from "./asset-db.service";

export type AssetTicket = BaseWorkOrder;

export async function createAssetTicket(
  values: AssetTicketFormValues,
  priority: WorkOrderPriority,
  files: File[]
) {
  const isHardwareRepair = values.assetRequestType === "Perbaikan Hardware";
  const isSoftwareRepair = values.assetRequestType === "Perbaikan Software";
  const isRepair = isHardwareRepair || isSoftwareRepair;

  const allAssets = values.assetId
    ? await fetchAssetsFromDb().catch(() => [])
    : [];
  const linkedAsset = values.assetId
    ? allAssets.find((a) => a.id === values.assetId)
    : undefined;

  const formattedDescription = [
    `[Tipe Permintaan: ${values.assetRequestType}]`,
    linkedAsset
      ? `[Aset Terkait: ${linkedAsset.assetTag} - ${linkedAsset.name} (${linkedAsset.brand || linkedAsset.brandModel})]`
      : null,
    values.issueType ? `[Jenis Kendala: ${values.issueType}]` : null,
    `[Kategori Aset: ${values.assetCategory}]`,
    `[Tujuan / Dampak: ${values.usagePurpose}]`,
    values.location ? `[Lokasi / Divisi: ${values.location}]` : null,
    "",
    values.description,
  ]
    .filter((line) => line !== null)
    .join("\n");

  // Also record in Supabase public.asset_repairs if it's a Hardware/Software repair ticket
  if (isRepair && values.assetId) {
    await createRepairInDb(
      {
        assetId: values.assetId,
        repairCategory: isHardwareRepair ? "Hardware" : "Software",
        issueType: values.issueType || "Kendala Umum",
        issueTitle: values.title,
        issueDescription: values.description,
        priority,
        reportedBy: linkedAsset?.currentPic || "Pemohon Work Order",
        reportedByEmail: linkedAsset?.currentPicEmail || "",
        assignedTechnician: "",
        vendorOrServiceCenter: "Internal IT Support",
        estimatedCost: 0,
      },
      allAssets,
      linkedAsset?.currentPic || "Pemohon Work Order"
    );
  }

  return submitWorkOrderTicket({
    title: values.title,
    brand: values.brand,
    category: WORK_ORDER_CATEGORIES.ASSET_MANAGEMENT,
    description: formattedDescription,
    deadline: values.deadline,
    priority,
    urgentReason: values.urgentReason,
    meetingType: values.meetingType,
    meetingDate: values.meetingDate,
    platform: isRepair
      ? `${values.assetRequestType} - ${values.assetCategory}`
      : values.assetCategory,
    files,
  });
}

export async function listAssetTickets() {
  const { data, error } = await supabase
    .from("work_orders")
    .select("*")
    .eq("category", WORK_ORDER_CATEGORIES.ASSET_MANAGEMENT)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data || []) as AssetTicket[];
}
