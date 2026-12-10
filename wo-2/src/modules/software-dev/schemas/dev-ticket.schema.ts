import * as z from "zod";
import { baseTicketSchemaFields, minWords } from "@/modules/shared";

export const DEV_TASK_TYPES = [
    {
        id: "Bug Fix",
        label: "Bug Fix",
        desc: "Perbaikan error/bug pada sistem",
    },
    {
        id: "New Feature",
        label: "New Feature",
        desc: "Tambah fitur baru ke sistem yang ada",
    },
    {
        id: "Maintenance",
        label: "Maintenance",
        desc: "Pemeliharaan & update rutin",
    },
    {
        id: "Develop New System",
        label: "Develop New System",
        desc: "Bangun sistem/aplikasi baru",
    },
] as const;

export const devTicketSchema = z.object({
    ...baseTicketSchemaFields,
    taskType: z.enum([
        "Bug Fix",
        "New Feature",
        "Maintenance",
        "Develop New System",
    ]),
    platform: z.string().min(1, "Platform harus diisi"),
    description: minWords(
        25,
        "Deskripsi lengkap / Brief minimal 25 kata agar tim developer memahami konteksnya"
    ),
    moduleAffected: z.string().optional(),
    reproductionSteps: z.string().optional(),
    userFlow: z.string().optional(),
    credentials: z.string().optional(),
});

export type DevTicketFormValues = z.infer<typeof devTicketSchema>;
