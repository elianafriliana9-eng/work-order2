"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { supabase } from "@/lib/supabase";
import {
    addWorkingDays,
    countWorkingDays,
    getDefaultDeadline,
    getHolidayDates,
    isDateAllowed,
    type Holiday,
} from "@/lib/working-days";

export function useTicketHolidays(
    selectedDeadline: string,
    onDefaultDeadline: (defaultDate: string) => void
) {
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [holidayDates, setHolidayDates] = useState<Set<string>>(new Set());
    const [formReady, setFormReady] = useState(false);

    useEffect(() => {
        const currentYear = new Date().getFullYear();
        supabase
            .from("holidays")
            .select("*")
            .gte("year", currentYear)
            .lte("year", currentYear + 1)
            .order("date", { ascending: true })
            .then(({ data }: { data: Holiday[] | null }) => {
                if (data) {
                    setHolidays(data);
                    setHolidayDates(getHolidayDates(data));
                }
            });
    }, []);

    useEffect(() => {
        if (holidays.length > 0 && !formReady) {
            onDefaultDeadline(
                format(getDefaultDeadline(holidayDates), "yyyy-MM-dd")
            );
            setFormReady(true);
        }
    }, [holidays, holidayDates, formReady, onDefaultDeadline]);

    const isUrgent = useMemo(() => {
        if (!selectedDeadline) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const deadlineDate = new Date(selectedDeadline + "T00:00:00");
        const workingDays = countWorkingDays(today, deadlineDate, holidayDates);
        return workingDays < 3;
    }, [selectedDeadline, holidayDates]);

    const deadlineWarning = useMemo(() => {
        if (!selectedDeadline) return null;
        const d = new Date(selectedDeadline + "T00:00:00");
        const check = isDateAllowed(d, holidayDates);

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const minAllowedDate = addWorkingDays(today, 2, holidayDates);

        if (!check.allowed) {
            return check.reason || "Tanggal tidak valid";
        }
        if (d < minAllowedDate) {
            return "SOP Pengajuan Tiket P1/Urgent minimal 2 Hari Kerja (Sabtu, Minggu, & Libur Nasional tidak dihitung)";
        }
        return null;
    }, [selectedDeadline, holidayDates]);

    const minDeadlineDate = useMemo(
        () => format(addWorkingDays(new Date(), 2, holidayDates), "yyyy-MM-dd"),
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
