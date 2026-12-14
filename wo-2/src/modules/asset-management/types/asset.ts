export type AssetCategory =
  | "Laptop"
  | "Desktop"
  | "Monitor"
  | "Server"
  | "Networking"
  | "Peripheral"
  | "Mobile Device"
  | "Printer / Scanner"
  | "Software / Lisensi"
  | "Lainnya";

export type AssetStatus =
  | "Aktif"
  | "Dalam Perbaikan"
  | "Tersedia"
  | "Afkir";

export type AssetCondition =
  | "Baik"
  | "Rusak Ringan"
  | "Dalam Perbaikan"
  | "Rusak Berat";

export type PurchasePriceRange =
  | "< Rp 5 Juta"
  | "Rp 5 - 10 Juta"
  | "Rp 10 - 20 Juta"
  | "Rp 20 - 50 Juta"
  | "> Rp 50 Juta";

export interface Asset {
  id: string;
  assetTag: string; // e.g. "AST-2026-001"
  name: string;
  category: AssetCategory;
  serialNumber: string;
  brand?: string; // e.g. "Apple", "Lenovo", "Dell", "Cisco"
  brandModel: string;
  specs: string;
  location: string;
  currentPic: string;
  currentPicRole: string;
  currentPicEmail: string;
  acquisitionDate: string; // YYYY-MM-DD
  purchaseYear?: number; // e.g. 2024
  acquisitionValue: number; // IDR
  purchasePriceRange?: PurchasePriceRange;
  condition: AssetCondition;
  status: AssetStatus;
  warrantyExpiry: string; // YYYY-MM-DD
  notes: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
  activeHandoverId?: string;
}

export type RepairCategory = "Hardware" | "Software";

export type RepairStatus =
  | "Open"
  | "Verifikasi"
  | "Eksekusi"
  | "Result"
  | "Selesai"
  | "Dibatalkan"
  // Legacy statuses kept for backward compatibility
  | "Diagnosa"
  | "Menunggu Part"
  | "Dalam Perbaikan"
  | "Testing / QC";

export type RepairPriority = "P1" | "P2" | "P3";

export interface RepairTimelineEntry {
  id: string;
  timestamp: string;
  status: RepairStatus;
  actor: string;
  note: string;
}

export interface AssetRepairTicket {
  id: string;
  source?: "asset_repair" | "work_order";
  workOrderId?: string;
  ticketNumber: string; // e.g. "RPR-2026-001"
  assetId: string;
  assetTag: string;
  assetName: string;
  assetBrand?: string;
  assetCategory?: AssetCategory | string;
  repairCategory: RepairCategory;
  issueType: string; // e.g. "LCD / Layar", "OS / Bootloop", etc.
  issueTitle: string;
  issueDescription: string;
  priority: RepairPriority;
  reportedBy: string;
  reportedByEmail?: string;
  reportedAt: string;
  assignedTechnician?: string;
  vendorOrServiceCenter?: string;
  status: RepairStatus;
  diagnosisNotes?: string;
  resolutionNotes?: string;
  estimatedCost?: number;
  actualCost?: number;
  slaDeadline?: string;
  slaHours?: number;
  slaNotes?: string;
  startedAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  resultAt?: string;
  completedAt?: string;
  feedbackRating?: number;
  feedbackComment?: string;
  feedbackConfirmed?: boolean;
  feedbackSubmittedAt?: string;
  headItReportedAt?: string;
  timeline: RepairTimelineEntry[];
  updatedAt: string;
}

export interface RepairMetrics {
  total: number;
  open: number;
  inProgress: number;
  completed: number;
  hardwareCount: number;
  softwareCount: number;
  totalRepairCost: number;
}

export type ActionType =
  | "REGISTRATION"
  | "HANDOVER"
  | "STATUS_CHANGE"
  | "MAINTENANCE"
  | "REPAIR_COMPLETED"
  | "RETIRED"
  | "SIGNATURE_COMPLETED"
  | "SIGNATURE_REVOKED";

export interface AuditTrailEntry {
  id: string;
  assetId: string;
  timestamp: string;
  actionType: ActionType;
  actor: string;
  actorRole: string;
  description: string;
  fromPic?: string;
  toPic?: string;
  notes?: string;
  documentNumber?: string;
}

export type SignerRole =
  | "Penyerah (IT)"
  | "Penerima (PIC Baru)"
  | "Mengetahui (Atasan)";

export type SignerState =
  | "pending"
  | "signed"
  | "declined"
  | "expired"
  | "revoked"
  | "superseded";

export interface SignerInfo {
  id: string;
  name: string;
  role: SignerRole;
  email: string;
  token: string; // Secure opaque token
  status: SignerState;
  signedAt?: string;
  signatureCertificate?: string;
  declinedAt?: string;
  declineReason?: string;
  expiresAt: string;
}

export type HandoverStatus =
  | "draft"
  | "pending_signatures"
  | "completed"
  | "declined"
  | "revoked"
  | "superseded";

export interface HandoverRecord {
  id: string;
  assetId: string;
  assetTag: string;
  assetName: string;
  documentNumber: string; // e.g. "BAST/IT/2026/03/001"
  documentVersion: string; // e.g. "v1.0"
  status: HandoverStatus;
  transferDate: string;
  reason: string;
  conditionAtTransfer: AssetCondition;
  locationAtTransfer: string;
  notes: string;
  signers: SignerInfo[];
  createdAt: string;
  updatedAt: string;
  revokedAt?: string;
  revokedReason?: string;
  supersededBy?: string;
}

export type UserRolePermission = "head_it" | "it_support" | "employee";

export interface AssetMetrics {
  total: number;
  active: number;
  inRepair: number;
  retiredOrAvailable: number;
  pendingSignature: number;
}
