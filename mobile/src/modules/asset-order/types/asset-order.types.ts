import type { Ionicons } from "@expo/vector-icons";

export type ServiceType =
  | "Perbaikan Hardware"
  | "Perbaikan Software"
  | "Pengadaan Baru"
  | "Mutasi / Pengembalian";

export type UrgencyLevel = "P1" | "P2" | "P3";

export interface AssetOption {
  id: string;
  asset_tag: string;
  name: string;
  brand: string;
  category: string;
}

export interface ServiceCardMeta {
  id: ServiceType;
  shortTitle: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export interface UrgencyCardMeta {
  id: UrgencyLevel;
  title: string;
  sub: string;
  icon: keyof typeof Ionicons.glyphMap;
  isUrgent?: boolean;
}

export const SERVICE_CARDS: ServiceCardMeta[] = [
  {
    id: "Perbaikan Hardware",
    shortTitle: "Perbaikan Hardware",
    subtitle: "Layar, baterai, printer",
    icon: "hardware-chip-outline",
  },
  {
    id: "Perbaikan Software",
    shortTitle: "Perbaikan Software",
    subtitle: "Crash, install, jaringan",
    icon: "code-slash-outline",
  },
  {
    id: "Pengadaan Baru",
    shortTitle: "Pengadaan Baru",
    subtitle: "Request perangkat baru",
    icon: "gift-outline",
  },
  {
    id: "Mutasi / Pengembalian",
    shortTitle: "Mutasi / Return",
    subtitle: "Pindah PIC atau kembali",
    icon: "swap-horizontal-outline",
  },
];

export const URGENCY_CARDS: UrgencyCardMeta[] = [
  {
    id: "P1",
    title: "Mendesak",
    sub: "P1 · Cepat",
    icon: "flame-outline",
    isUrgent: true,
  },
  {
    id: "P2",
    title: "Normal",
    sub: "P2 · Standar",
    icon: "flash-outline",
  },
  {
    id: "P3",
    title: "Santai",
    sub: "P3 · Rendah",
    icon: "time-outline",
  },
];
