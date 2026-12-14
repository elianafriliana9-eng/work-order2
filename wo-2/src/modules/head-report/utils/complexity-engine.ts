import { countWorkingDays } from "@/lib/working-days";
import type { ComplexityResult, WorkOrder } from "../types/head-report.types";

export function detectComplexity(wo: WorkOrder): ComplexityResult {
  let score = 0;
  const factors: string[] = [];

  if (wo.category === "Programming") {
    score += 3;
    factors.push("Kategori: Programming");
  } else if (wo.category === "Design") {
    score += 1.5;
    factors.push("Kategori: Design");
  } else if (wo.category === "Asset") {
    score += 1;
    factors.push("Kategori: Asset");
  }

  if (wo.task_type === "Develop New System") {
    score += 4;
    factors.push("Tipe: Develop New System");
  } else if (wo.task_type === "New Feature") {
    score += 3;
    factors.push("Tipe: New Feature");
  } else if (wo.task_type === "Bug Fix") {
    score += 2;
    factors.push("Tipe: Bug Fix");
  } else if (wo.task_type === "Maintenance") {
    score += 1;
    factors.push("Tipe: Maintenance");
  }

  const descLen = wo.description?.length || 0;
  if (descLen > 500) {
    score += 2;
    factors.push("Deskripsi sangat panjang (>500 char)");
  } else if (descLen > 200) {
    score += 1;
    factors.push("Deskripsi cukup detail");
  }

  if (wo.priority === "P1") {
    score += 2;
    factors.push("Prioritas: P1 (Urgent)");
  }

  if (wo.revision_count && wo.revision_count > 0) {
    score += wo.revision_count * 0.5;
    factors.push(`${wo.revision_count} revisi tercatat`);
  }

  if (wo.created_at && wo.deadline) {
    const created = new Date(wo.created_at).getTime();
    const deadline = new Date(wo.deadline).getTime();
    const daysDiff = (deadline - created) / (1000 * 60 * 60 * 24);
    if (daysDiff <= 1) {
      score += 3;
      factors.push("Deadline sangat ketat (≤1 hari kerja)");
    } else if (daysDiff <= 3) {
      score += 2;
      factors.push("Deadline ketat (≤3 hari kerja)");
    } else if (daysDiff <= 7) {
      score += 1;
      factors.push("Deadline moderat (≤7 hari kerja)");
    }
  }

  if (wo.reproduction_steps && wo.reproduction_steps.length > 50) {
    score += 1;
    factors.push("Ada langkah reproduksi bug");
  }
  if (wo.user_flow && wo.user_flow.length > 50) {
    score += 1.5;
    factors.push("Ada user flow definition");
  }

  if (wo.module_affected && wo.module_affected.includes(",")) {
    score += 1.5;
    factors.push("Multi-modul terpengaruh");
  }

  const textToCheck = `${wo.title} ${wo.description}`.toLowerCase();
  if (textToCheck.includes("video") || textToCheck.includes("vidio")) {
    if (score < 7) score = 7;
    factors.push("Mengandung kata Video/Vidio (Otomatis High/Critical)");
  }

  if (score >= 10) {
    return {
      score,
      level: "Critical",
      factors,
      color: "text-red-600 dark:text-red-400",
      bgColor:
        "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/20",
    };
  }
  if (score >= 7) {
    return {
      score,
      level: "High",
      factors,
      color: "text-orange-600 dark:text-orange-400",
      bgColor:
        "bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/20",
    };
  }
  if (score >= 4) {
    return {
      score,
      level: "Medium",
      factors,
      color: "text-amber-600 dark:text-amber-400",
      bgColor:
        "bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20",
    };
  }
  return {
    score,
    level: "Low",
    factors,
    color: "text-green-600 dark:text-green-400",
    bgColor:
      "bg-green-50 dark:bg-green-500/10 border-green-200 dark:border-green-500/20",
  };
}

export function daysBetween(
  date1: string,
  date2: string,
  holidayDatesSet?: Set<string>
): number {
  if (holidayDatesSet && holidayDatesSet.size > 0) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    if (d1 <= d2) {
      return countWorkingDays(d1, d2, holidayDatesSet);
    }
    return countWorkingDays(d2, d1, holidayDatesSet);
  }
  const t1 = new Date(date1).getTime();
  const t2 = new Date(date2).getTime();
  return Math.round(Math.abs(t2 - t1) / (1000 * 60 * 60 * 24));
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
