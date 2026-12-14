export interface MobileAsset {
  id: string;
  asset_tag: string;
  name: string;
  brand: string;
  category: string;
  specs: string;
  condition: string;
  status: string;
  purchase_year: number;
  purchase_price_range: string;
  current_pic?: string | null;
}

export interface MobileRepair {
  id: string;
  work_order_id?: string | null;
  ticket_number: string;
  asset_tag: string;
  asset_name: string;
  repair_category: "Hardware" | "Software";
  issue_title: string;
  status: string;
  resolution_notes?: string | null;
  sla_deadline: string | null;
  assigned_technician: string | null;
  feedback_rating?: number | null;
  feedback_comment?: string | null;
  feedback_submitted_at?: string | null;
  head_it_reported_at?: string | null;
}

export interface MobilePendingBast {
  handoverId: string;
  signerId: string;
  signerRole: string;
  documentNumber: string;
  assetTag: string;
  assetName: string;
  reason: string;
  conditionAtTransfer: string;
}

export const REPAIR_STEPS = [
  "Terbit",
  "Verifikasi",
  "Eksekusi",
  "Result",
  "Feedback",
] as const;

export function getRepairStepIndex(status: string): number {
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
