import type {
  Asset,
  AssetRepairTicket,
  RepairMetrics,
  RepairStatus,
} from "../types/asset";
import type { RepairTicketFormValues } from "../schemas/asset-inventory.schema";
import { getStoredAssets, syncAssetRepairState } from "./mock-assets";

const STORAGE_KEY_REPAIRS = "wo2_assets_repairs_v1";

const INITIAL_REPAIRS: AssetRepairTicket[] = [
  {
    id: "rpr-001",
    ticketNumber: "RPR-2026-001",
    assetId: "ast-005",
    assetTag: "AST-2026-005",
    assetName: "Cisco Catalyst 9300 48-Port PoE+",
    assetBrand: "Cisco",
    assetCategory: "Networking",
    repairCategory: "Hardware",
    issueType: "Port / Konektivitas / Jaringan",
    issueTitle: "Port 23-28 Intermittent PoE Drop",
    issueDescription:
      "Port 23 hingga 28 pada switch lantai 2 sering mengalami disconnect dan drop power PoE untuk access point secara acak setiap 2-3 jam.",
    priority: "P1",
    reportedBy: "Rian Pratama",
    reportedByEmail: "rian.pratama@digitaltech.id",
    reportedAt: "2026-03-02T09:15:00Z",
    assignedTechnician: "Rian Pratama (Network Ops)",
    vendorOrServiceCenter: "PT Mitra Cisco Indonesia (RMA)",
    status: "Menunggu Part",
    diagnosisNotes:
      "Hasil uji loopback & log syslog menunjukkan modul PoE controller pada bank port 2 mengalami overheating.",
    estimatedCost: 4500000,
    actualCost: 0,
    startedAt: "2026-03-02T11:00:00Z",
    timeline: [
      {
        id: "tl-001",
        timestamp: "2026-03-02T09:15:00Z",
        status: "Open",
        actor: "Rian Pratama",
        note: "Tiket perbaikan hardware dibuat karena port 23-28 intermittent.",
      },
      {
        id: "tl-002",
        timestamp: "2026-03-02T11:00:00Z",
        status: "Diagnosa",
        actor: "Ahmad Fauzi",
        note: "Pengecekan log & tes beban PoE dilakukan di rack Lt. 2.",
      },
      {
        id: "tl-003",
        timestamp: "2026-03-03T14:20:00Z",
        status: "Menunggu Part",
        actor: "Ahmad Fauzi",
        note: "Pengajuan penggantian modul PoE ke vendor Cisco (estimasi 5 hari kerja).",
      },
    ],
    updatedAt: "2026-03-03T14:20:00Z",
  },
  {
    id: "rpr-002",
    ticketNumber: "RPR-2026-002",
    assetId: "ast-001",
    assetTag: "AST-2026-001",
    assetName: 'MacBook Pro 16" M3 Max',
    assetBrand: "Apple",
    assetCategory: "Laptop",
    repairCategory: "Software",
    issueType: "Email / VPN / Akses Jaringan",
    issueTitle: "Konfigurasi VPN & Sertifikat SSL Internal Error Setelah Update macOS",
    issueDescription:
      "Setelah update macOS terbaru, client WireGuard/VPN kantor gagal handshake dan Docker Desktop gagal resolve DNS internal staging.",
    priority: "P2",
    reportedBy: "Budi Santoso",
    reportedByEmail: "budi.santoso@digitaltech.id",
    reportedAt: "2026-02-18T08:30:00Z",
    assignedTechnician: "Dedi Kurniawan (IT Support)",
    vendorOrServiceCenter: "Internal IT Support",
    status: "Selesai",
    diagnosisNotes:
      "Profil sertifikat root CA kantor ter-reset setelah upgrade OS dan resolver DNS split-tunnel bentrok dengan daemon Docker.",
    resolutionNotes:
      "Re-install sertifikat root CA internal, update konfigurasi WireGuard split-DNS, dan verifikasi akses staging & repo berjalan normal.",
    estimatedCost: 0,
    actualCost: 0,
    startedAt: "2026-02-18T09:00:00Z",
    completedAt: "2026-02-18T11:45:00Z",
    timeline: [
      {
        id: "tl-004",
        timestamp: "2026-02-18T08:30:00Z",
        status: "Open",
        actor: "Budi Santoso",
        note: "Melaporkan kendala software VPN & DNS internal setelah update OS.",
      },
      {
        id: "tl-005",
        timestamp: "2026-02-18T09:00:00Z",
        status: "Dalam Perbaikan",
        actor: "Dedi Kurniawan",
        note: "Re-konfigurasi VPN split-DNS dan instalasi ulang sertifikat internal.",
      },
      {
        id: "tl-006",
        timestamp: "2026-02-18T11:45:00Z",
        status: "Selesai",
        actor: "Dedi Kurniawan",
        note: "Pengujian akses VPN, SSH, dan Docker staging lulus QC.",
      },
    ],
    updatedAt: "2026-02-18T11:45:00Z",
  },
  {
    id: "rpr-003",
    ticketNumber: "RPR-2026-003",
    assetId: "ast-002",
    assetTag: "AST-2026-002",
    assetName: "ThinkPad T14s Gen 4 AMD",
    assetBrand: "Lenovo",
    assetCategory: "Laptop",
    repairCategory: "Software",
    issueType: "Performa Lambat / Optimasi OS",
    issueTitle: "CPU Usage Tinggi & Blue Screen Saat Menjalankan Container",
    issueDescription:
      "Laptop sering mengalami BSOD (HYPERVISOR_ERROR) saat menjalankan WSL2 dan beberapa service container sekaligus.",
    priority: "P2",
    reportedBy: "Siti Rahma",
    reportedByEmail: "siti.rahma@digitaltech.id",
    reportedAt: "2026-03-04T10:00:00Z",
    assignedTechnician: "Dedi Kurniawan (IT Support)",
    vendorOrServiceCenter: "Internal IT Support",
    status: "Diagnosa",
    diagnosisNotes:
      "Sedang analisa dump file minidump Windows dan pengecekan versi BIOS serta driver chipset AMD.",
    estimatedCost: 0,
    actualCost: 0,
    startedAt: "2026-03-04T10:40:00Z",
    timeline: [
      {
        id: "tl-007",
        timestamp: "2026-03-04T10:00:00Z",
        status: "Open",
        actor: "Siti Rahma",
        note: "Tiket perbaikan software dibuka untuk kendala BSOD saat menjalankan WSL2.",
      },
      {
        id: "tl-008",
        timestamp: "2026-03-04T10:40:00Z",
        status: "Diagnosa",
        actor: "Dedi Kurniawan",
        note: "Menarik crash dump & memeriksa kompatibilitas driver chipset/BIOS.",
      },
    ],
    updatedAt: "2026-03-04T10:40:00Z",
  },
];

function isBrowser() {
  return typeof window !== "undefined";
}

export function getStoredRepairs(): AssetRepairTicket[] {
  if (!isBrowser()) return INITIAL_REPAIRS;
  const raw = localStorage.getItem(STORAGE_KEY_REPAIRS);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY_REPAIRS, JSON.stringify(INITIAL_REPAIRS));
    return INITIAL_REPAIRS;
  }
  try {
    return JSON.parse(raw) as AssetRepairTicket[];
  } catch {
    return INITIAL_REPAIRS;
  }
}

export function saveRepairs(repairs: AssetRepairTicket[]) {
  if (!isBrowser()) return;
  localStorage.setItem(STORAGE_KEY_REPAIRS, JSON.stringify(repairs));
}

export function getRepairsByAssetId(assetId: string): AssetRepairTicket[] {
  return getStoredRepairs()
    .filter((r) => r.assetId === assetId)
    .sort(
      (a, b) =>
        new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()
    );
}

export function getRepairMetrics(): RepairMetrics {
  const repairs = getStoredRepairs();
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

export function createRepairTicket(
  values: RepairTicketFormValues,
  actorName?: string
): AssetRepairTicket {
  const repairs = getStoredRepairs();
  const assets = getStoredAssets();
  const linkedAsset: Asset | undefined = assets.find(
    (a) => a.id === values.assetId
  );

  const now = new Date().toISOString();
  const nextNumber = repairs.length + 1;
  const ticketNumber = `RPR-${new Date().getFullYear()}-${String(
    nextNumber
  ).padStart(3, "0")}`;

  const newTicket: AssetRepairTicket = {
    id: `rpr-${Date.now()}`,
    ticketNumber,
    assetId: values.assetId,
    assetTag: linkedAsset?.assetTag || "AST-UNKNOWN",
    assetName: linkedAsset?.name || "Aset Tidak Diketahui",
    assetBrand: linkedAsset?.brand || linkedAsset?.brandModel?.split(" ")[0],
    assetCategory: linkedAsset?.category || "Lainnya",
    repairCategory: values.repairCategory,
    issueType: values.issueType,
    issueTitle: values.issueTitle,
    issueDescription: values.issueDescription,
    priority: values.priority,
    reportedBy: values.reportedBy,
    reportedByEmail: values.reportedByEmail || "",
    reportedAt: now,
    assignedTechnician: values.assignedTechnician || "Belum ditugaskan",
    vendorOrServiceCenter: values.vendorOrServiceCenter || "Internal IT Support",
    status: "Open",
    estimatedCost: values.estimatedCost || 0,
    actualCost: 0,
    timeline: [
      {
        id: `tl-${Date.now()}`,
        timestamp: now,
        status: "Open",
        actor: actorName || values.reportedBy,
        note: `Tiket perbaikan ${values.repairCategory} dibuat (${values.issueType}): ${values.issueTitle}`,
      },
    ],
    updatedAt: now,
  };

  saveRepairs([newTicket, ...repairs]);

  // Sync linked asset status for Hardware repairs or P1 urgent issues
  if (linkedAsset && values.repairCategory === "Hardware") {
    syncAssetRepairState(
      linkedAsset.id,
      "Dalam Perbaikan",
      "Dalam Perbaikan",
      actorName || values.reportedBy,
      `Tiket perbaikan ${ticketNumber} (${values.repairCategory} - ${values.issueType}) dibuka.`
    );
  }

  return newTicket;
}

export interface UpdateRepairTicketPayload {
  status: RepairStatus;
  assignedTechnician?: string;
  vendorOrServiceCenter?: string;
  diagnosisNotes?: string;
  resolutionNotes?: string;
  estimatedCost?: number;
  actualCost?: number;
  note: string;
  actor: string;
  restoreAssetCondition?: "Baik" | "Rusak Ringan" | "Rusak Berat";
}

export function updateRepairTicket(
  repairId: string,
  payload: UpdateRepairTicketPayload
): AssetRepairTicket | null {
  const repairs = getStoredRepairs();
  const idx = repairs.findIndex((r) => r.id === repairId);
  if (idx === -1) return null;

  const existing = repairs[idx];
  const now = new Date().toISOString();

  const updated: AssetRepairTicket = {
    ...existing,
    status: payload.status,
    assignedTechnician:
      payload.assignedTechnician !== undefined
        ? payload.assignedTechnician
        : existing.assignedTechnician,
    vendorOrServiceCenter:
      payload.vendorOrServiceCenter !== undefined
        ? payload.vendorOrServiceCenter
        : existing.vendorOrServiceCenter,
    diagnosisNotes:
      payload.diagnosisNotes !== undefined
        ? payload.diagnosisNotes
        : existing.diagnosisNotes,
    resolutionNotes:
      payload.resolutionNotes !== undefined
        ? payload.resolutionNotes
        : existing.resolutionNotes,
    estimatedCost:
      payload.estimatedCost !== undefined
        ? payload.estimatedCost
        : existing.estimatedCost,
    actualCost:
      payload.actualCost !== undefined
        ? payload.actualCost
        : existing.actualCost,
    startedAt:
      existing.startedAt ||
      (payload.status !== "Open" ? now : undefined),
    completedAt:
      payload.status === "Selesai" ? now : existing.completedAt,
    timeline: [
      ...existing.timeline,
      {
        id: `tl-${Date.now()}`,
        timestamp: now,
        status: payload.status,
        actor: payload.actor,
        note: payload.note || `Status diperbarui ke ${payload.status}`,
      },
    ],
    updatedAt: now,
  };

  repairs[idx] = updated;
  saveRepairs(repairs);

  // Auto-sync asset status & condition
  if (
    ["Diagnosa", "Menunggu Part", "Dalam Perbaikan", "Testing / QC"].includes(
      payload.status
    )
  ) {
    syncAssetRepairState(
      existing.assetId,
      "Dalam Perbaikan",
      "Dalam Perbaikan",
      payload.actor,
      `Perbaikan ${existing.ticketNumber} (${existing.repairCategory}) berstatus ${payload.status}.`
    );
  } else if (payload.status === "Selesai") {
    syncAssetRepairState(
      existing.assetId,
      "Aktif",
      payload.restoreAssetCondition || "Baik",
      payload.actor,
      `Perbaikan ${existing.ticketNumber} selesai. ${payload.resolutionNotes || payload.note}`,
      true
    );
  }

  return updated;
}

export function resetRepairData() {
  if (!isBrowser()) return;
  localStorage.setItem(STORAGE_KEY_REPAIRS, JSON.stringify(INITIAL_REPAIRS));
}
