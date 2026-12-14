export type UserRole =
  | "user"
  | "management"
  | "head_it"
  | "designer"
  | "it_dev"
  | "it_support";

export function canRequestDevelopment(role?: string | null): boolean {
  return role === "management" || role === "head_it" || role === "it_dev";
}

export function canRequestDesign(role?: string | null): boolean {
  return role === "management" || role === "head_it" || role === "designer";
}

export const BRAND_OPTIONS = [
  "Head Office",
  "Kingtech",
  "Pioneer Wrap",
  "Galaxy Port",
  "Robust Pack",
  "First Secure",
  "Starwrap",
  "Urban",
  "Latte story",
  "Papimart",
  "Point one",
  "Bekal yuk",
  "M mart",
  "Papicoffe",
  "Serenity Blossom",
  "Datacell",
  "Pointcell",
  "Kingcell",
  "Telkomsel",
] as const;

export const ASSET_CATEGORIES = [
  "Laptop",
  "Desktop",
  "Monitor",
  "Server",
  "Networking",
  "Peripheral",
  "Mobile Device",
  "Printer / Scanner",
  "Software / Lisensi",
  "Lainnya",
] as const;

export const HARDWARE_ISSUES = [
  "LCD / Layar Bermasalah",
  "Baterai / Charger / Power",
  "Keyboard / Trackpad / Mouse",
  "RAM / SSD / Storage",
  "Motherboard / Overheating",
  "Port / Konektivitas / Jaringan",
  "Printer / Scanner Macet",
  "Kerusakan Fisik / Lainnya",
] as const;

export const SOFTWARE_ISSUES = [
  "OS Crash / Bootloop / Blue Screen",
  "Instalasi / Update Aplikasi",
  "Driver / Peripheral Tidak Terdeteksi",
  "Virus / Malware / Keamanan",
  "Lisensi / Aktivasi Software",
  "Email / VPN / Akses Jaringan",
  "Backup & Data Recovery",
  "Performa Lambat / Optimasi OS",
] as const;

export const DEV_TASK_TYPES = [
  "Bug Fix",
  "New Feature",
  "Maintenance",
  "Develop New System",
] as const;
