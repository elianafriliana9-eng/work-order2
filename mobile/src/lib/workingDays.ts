import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface Holiday {
  id: string;
  date: string;
  name: string;
  description?: string;
  year: number;
  source: string;
}

const WEEKEND_DAYS = [0, 6];

export function formatYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getHolidayDates(holidays: Holiday[]): Set<string> {
  return new Set(holidays.map((h) => h.date));
}

export function isWeekend(date: Date): boolean {
  return WEEKEND_DAYS.includes(date.getDay());
}

export function isWorkingDay(date: Date, holidayDates: Set<string>): boolean {
  return !isWeekend(date) && !holidayDates.has(formatYMD(date));
}

export function addWorkingDays(
  from: Date,
  n: number,
  holidayDates: Set<string>
): Date {
  const result = new Date(from);
  result.setHours(0, 0, 0, 0);
  let added = 0;
  while (added < n) {
    result.setDate(result.getDate() + 1);
    if (isWorkingDay(result, holidayDates)) {
      added++;
    }
  }
  return result;
}

export function countWorkingDays(
  from: Date,
  to: Date,
  holidayDates: Set<string>
): number {
  const start = new Date(from);
  start.setHours(0, 0, 0, 0);
  const end = new Date(to);
  end.setHours(0, 0, 0, 0);

  if (start >= end) return 0;

  let count = 0;
  const current = new Date(start);
  while (current < end) {
    current.setDate(current.getDate() + 1);
    if (isWorkingDay(current, holidayDates)) {
      count++;
    }
  }
  return count;
}

export function getNextWorkingDay(date: Date, holidayDates: Set<string>): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() + 1);
  while (!isWorkingDay(result, holidayDates)) {
    result.setDate(result.getDate() + 1);
  }
  return result;
}

export function getDefaultDeadline(holidayDates: Set<string>): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (isWorkingDay(today, holidayDates)) {
    const nextDay = new Date(today);
    nextDay.setDate(nextDay.getDate() + 1);
    if (isWorkingDay(nextDay, holidayDates)) {
      return addWorkingDays(today, 3, holidayDates);
    }
  }

  const next = getNextWorkingDay(today, holidayDates);
  return addWorkingDays(next, 3, holidayDates);
}

export function isDateAllowed(
  date: Date,
  holidayDates: Set<string>
): { allowed: boolean; reason?: string } {
  const dateStr = formatYMD(date);
  if (isWeekend(date)) {
    const days = [
      "Minggu",
      "Senin",
      "Selasa",
      "Rabu",
      "Kamis",
      "Jum'at",
      "Sabtu",
    ];
    return {
      allowed: false,
      reason: `${days[date.getDay()]} adalah hari libur akhir pekan`,
    };
  }
  if (holidayDates.has(dateStr)) {
    return {
      allowed: false,
      reason: `${dateStr} adalah hari libur nasional`,
    };
  }
  return { allowed: true };
}

export function useTicketHolidays(
  selectedDeadline: string,
  onDefaultDeadline: (defaultDate: string) => void
) {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set());
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const currentYear = new Date().getFullYear();
    supabase
      .from("holidays")
      .select("*")
      .gte("year", currentYear)
      .lte("year", currentYear + 1)
      .order("date", { ascending: true })
      .then(({ data }) => {
        const list = (data || []) as Holiday[];
        const dates = getHolidayDates(list);
        setHolidays(list);
        setHolidayDates(dates);
        if (!initialized) {
          onDefaultDeadline(formatYMD(getDefaultDeadline(dates)));
          setInitialized(true);
        }
      });
  }, [initialized, onDefaultDeadline]);

  const isValidFormat = /^\d{4}-\d{2}-\d{2}$/.test(selectedDeadline);

  const isUrgent = useMemo(() => {
    if (!isValidFormat) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deadlineDate = new Date(`${selectedDeadline}T00:00:00`);
    if (Number.isNaN(deadlineDate.getTime())) return false;
    const workingDays = countWorkingDays(today, deadlineDate, holidayDates);
    return workingDays < 3;
  }, [selectedDeadline, isValidFormat, holidayDates]);

  const deadlineWarning = useMemo(() => {
    if (!selectedDeadline) return null;
    if (!isValidFormat) return "Format tanggal harus YYYY-MM-DD";
    const d = new Date(`${selectedDeadline}T00:00:00`);
    if (Number.isNaN(d.getTime())) return "Tanggal tidak valid";

    const check = isDateAllowed(d, holidayDates);
    if (!check.allowed) {
      return check.reason || "Tanggal tidak valid";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const minAllowedDate = addWorkingDays(today, 2, holidayDates);
    if (d < minAllowedDate) {
      return "SOP Pengajuan Tiket P1/Urgent minimal 2 Hari Kerja (Sabtu, Minggu, & Libur Nasional tidak dihitung)";
    }
    return null;
  }, [selectedDeadline, isValidFormat, holidayDates]);

  const minDeadlineDate = useMemo(
    () => formatYMD(addWorkingDays(new Date(), 2, holidayDates)),
    [holidayDates]
  );

  return {
    holidays,
    holidayDates,
    isUrgent,
    deadlineWarning,
    minDeadlineDate,
  };
}
