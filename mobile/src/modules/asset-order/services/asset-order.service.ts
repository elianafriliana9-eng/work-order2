import { supabase } from "@/lib/supabase";
import type {
  AssetOption,
  ServiceType,
  UrgencyLevel,
} from "../types/asset-order.types";

export async function fetchActiveUserAssets(): Promise<AssetOption[]> {
  const { data } = await supabase
    .from("assets")
    .select("id, asset_tag, name, brand, category")
    .neq("status", "Afkir");
  return (data as AssetOption[]) || [];
}

export interface SubmitAssetOrderPayload {
  userId: string;
  userEmail: string;
  reporterName: string;
  serviceType: ServiceType;
  linkedAsset?: AssetOption;
  assetCategory: string;
  issueType: string;
  priority: UrgencyLevel;
  divisionLocation: string;
  title: string;
  description: string;
}

export async function submitAssetOrder(
  payload: SubmitAssetOrderPayload
): Promise<void> {
  const isHardware = payload.serviceType === "Perbaikan Hardware";
  const isSoftware = payload.serviceType === "Perbaikan Software";
  const isRepair = isHardware || isSoftware;
  const linked = payload.linkedAsset;

  // 1. Insert into work_orders first to obtain reference ID
  const { data: woRow, error: woErr } = await supabase
    .from("work_orders")
    .insert([
      {
        user_id: payload.userId,
        title: payload.title.trim(),
        brand: payload.divisionLocation.trim() || "Head Office",
        category: "Asset",
        description: `[${payload.serviceType}] ${
          linked ? `[${linked.asset_tag} - ${linked.name}] ` : ""
        }${isRepair ? `[${payload.issueType}] ` : ""}\n\n${payload.description.trim()}`,
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
        priority: payload.priority,
        status: "Open",
        meeting_type: null,
        platform: `${payload.serviceType} (${payload.assetCategory})`,
      },
    ])
    .select("id")
    .single();
  if (woErr) throw woErr;

  // 2. Always insert into asset_repairs for Hardware/Software repairs
  if (isRepair) {
    const now = new Date().toISOString();
    const { error: repErr } = await supabase.from("asset_repairs").insert([
      {
        work_order_id: woRow?.id || null,
        asset_id: linked?.id || null,
        asset_tag: linked?.asset_tag || "UMUM",
        asset_name:
          linked?.name || payload.assetCategory || "Perangkat Umum",
        asset_brand:
          linked?.brand || payload.divisionLocation.trim() || "Head Office",
        asset_category: linked?.category || payload.assetCategory,
        repair_category: isHardware ? "Hardware" : "Software",
        issue_type: payload.issueType,
        issue_title: payload.title.trim(),
        issue_description: payload.description.trim(),
        priority: payload.priority,
        reported_by_id: payload.userId,
        reported_by: payload.reporterName,
        reported_by_email: payload.userEmail,
        status: "Open",
        timeline: [
          {
            id: `tl-${Date.now()}`,
            timestamp: now,
            status: "Open",
            actor: payload.reporterName,
            note: `Tiket perbaikan ${
              isHardware ? "Hardware" : "Software"
            } diajukan via Mobile App`,
          },
        ],
      },
    ]);
    if (repErr) throw repErr;
  }
}
