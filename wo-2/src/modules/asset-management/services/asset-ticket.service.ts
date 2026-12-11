import { supabase } from "@/lib/supabase";
import {
  WORK_ORDER_CATEGORIES,
  type BaseWorkOrder,
} from "@/modules/shared";
import type { AssetTicketFormValues } from "../schemas/asset-ticket.schema";
import type { Asset } from "../types/asset";
import { createRepairInDb } from "./asset-db.service";

export type AssetTicket = BaseWorkOrder;

export async function createAssetTicket(
  values: AssetTicketFormValues,
  assets: Asset[],
  files: File[]
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Silakan login terlebih dahulu sebelum mengirim tiket.");
  }

  const isHardwareRepair = values.assetRequestType === "Perbaikan Hardware";
  const isSoftwareRepair = values.assetRequestType === "Perbaikan Software";
  const isRepair = isHardwareRepair || isSoftwareRepair;

  const linkedAsset = values.assetId
    ? assets.find((a) => a.id === values.assetId)
    : undefined;

  // 1. If Hardware or Software repair & linked to an inventory asset, create directly in public.asset_repairs
  let createdRepairNumber: string | null = null;
  if (isRepair && linkedAsset) {
    const repair = await createRepairInDb(
      {
        assetId: linkedAsset.id,
        repairCategory: isHardwareRepair ? "Hardware" : "Software",
        issueType: values.issueType || "Kendala Umum",
        issueTitle: values.title,
        issueDescription: values.description,
        priority: values.priority,
        reportedBy: values.reporterName,
        reportedByEmail: values.reporterEmail || user.email || "",
        assignedTechnician: "",
        vendorOrServiceCenter: "Internal IT Support",
        estimatedCost: 0,
      },
      assets,
      values.reporterName
    );
    createdRepairNumber = repair.ticketNumber;
  }

  // 2. Also create a work_orders record so it appears on the user's dashboard & admin ticket list
  const detailLines = [
    `[Layanan Aset: ${values.assetRequestType}]`,
    createdRepairNumber ? `[No. Track Perbaikan: ${createdRepairNumber}]` : null,
    linkedAsset
      ? `[Aset: ${linkedAsset.assetTag} - ${linkedAsset.name} (${linkedAsset.brand || linkedAsset.brandModel})]`
      : `[Jenis Aset: ${values.assetCategory}]`,
    isRepair && values.issueType ? `[Jenis Kendala: ${values.issueType}]` : null,
    values.assetRequestType === "Pengadaan Baru" && values.requestedSpecs
      ? `[Spesifikasi Diminta: ${values.requestedSpecs}]`
      : null,
    values.assetRequestType === "Mutasi / Pengembalian"
      ? `[Tujuan PIC / Gudang: ${values.targetPic}] [Kondisi Saat Ini: ${values.currentCondition}]`
      : null,
    `[Pelapor: ${values.reporterName} | Lokasi/Divisi: ${values.divisionLocation}]`,
    "",
    values.description,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const defaultDeadline =
    values.neededDate ||
    new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const { data: woData, error: woError } = await supabase
    .from("work_orders")
    .insert([
      {
        user_id: user.id,
        title: values.title,
        brand: values.divisionLocation,
        category: WORK_ORDER_CATEGORIES.ASSET_MANAGEMENT,
        description: detailLines,
        deadline: defaultDeadline,
        priority: values.priority,
        status: "Open",
        platform: `${values.assetRequestType} (${values.assetCategory})`,
      },
    ])
    .select()
    .single();

  if (woError) throw woError;

  // 3. Upload optional photo/document attachments
  if (files.length > 0 && woData?.id) {
    for (const file of files) {
      const fileExt = file.name.split(".").pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${user.id}/${woData.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("attachments")
        .upload(filePath, file);
      if (uploadError) continue;

      const {
        data: { publicUrl },
      } = supabase.storage.from("attachments").getPublicUrl(filePath);

      await supabase.from("work_order_attachments").insert([
        {
          wo_id: woData.id,
          file_url: publicUrl,
          file_type: file.type,
        },
      ]);
    }
  }

  return {
    workOrder: woData,
    repairTicketNumber: createdRepairNumber,
  };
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
