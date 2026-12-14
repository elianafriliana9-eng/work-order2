import { supabase } from "@/lib/supabase";
import type {
  MobileAsset,
  MobilePendingBast,
  MobileRepair,
} from "../types/assets-tab.types";

export async function fetchAssetsTabData(userId: string, userEmail: string) {
  const normalizedEmail = userEmail.toLowerCase();

  const [assetsRes, repairsRes, handoversRes] = await Promise.all([
    supabase
      .from("assets")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("asset_repairs")
      .select("*")
      .order("reported_at", { ascending: false }),
    supabase
      .from("asset_handovers")
      .select(
        "id, document_number, status, reason, condition_at_transfer, assets:asset_id(asset_tag, name), asset_handover_signers(id, signer_id, signer_email, signer_role, status)"
      )
      .in("status", ["pending_signatures", "partially_signed"])
      .order("created_at", { ascending: false }),
  ]);

  const pendingBasts: MobilePendingBast[] = [];
  for (const h of (handoversRes.data as any[]) || []) {
    const signers = Array.isArray(h.asset_handover_signers)
      ? h.asset_handover_signers
      : [];
    const mySigner = signers.find(
      (s: any) =>
        s.status === "pending" &&
        (s.signer_id === userId ||
          (s.signer_email || "").toLowerCase() === normalizedEmail)
    );
    if (mySigner) {
      pendingBasts.push({
        handoverId: h.id,
        signerId: mySigner.id,
        signerRole: mySigner.signer_role,
        documentNumber: h.document_number,
        assetTag: h.assets?.asset_tag || "-",
        assetName: h.assets?.name || "Aset",
        reason: h.reason || "",
        conditionAtTransfer: h.condition_at_transfer || "Baik",
      });
    }
  }

  return {
    assets: (assetsRes.data as MobileAsset[]) || [],
    repairs: (repairsRes.data as MobileRepair[]) || [],
    pendingBasts,
  };
}

export async function signBastHandover(signerId: string) {
  return supabase.rpc("sign_bast_handover", {
    p_signer_id: signerId,
    p_action: "sign",
    p_decline_reason: null,
  });
}

export async function submitMobileRepairFeedback(params: {
  repairId: string;
  rating: number;
  comment: string;
  confirmed: boolean;
}) {
  return supabase.rpc("submit_repair_feedback", {
    p_repair_id: params.repairId,
    p_rating: params.rating,
    p_comment: params.comment.trim(),
    p_confirmed: params.confirmed,
  });
}
