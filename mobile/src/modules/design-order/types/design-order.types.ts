export type MeetingType = "Online" | "Offline";

export interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface BrandOutletRow {
  id: string;
  outlet_name: string;
  location_detail: string | null;
}

export const TOTAL_STEPS = 5;

export const STEP_TITLES = [
  "Informasi Dasar",
  "Detail Brief Design",
  "Jadwal Meeting",
  "Timeline & Urgency",
  "Lampiran & Review",
] as const;

export const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/jpg",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;
}

export function normalizeMeetingDate(raw: string): string | null {
  const cleaned = raw.trim().replace(" ", "T");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}
