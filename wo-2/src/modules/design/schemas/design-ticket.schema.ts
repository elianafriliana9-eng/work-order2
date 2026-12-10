import * as z from "zod";
import { baseTicketSchemaFields, minWords } from "@/modules/shared";

export const designTicketSchema = z.object({
    ...baseTicketSchemaFields,
    concept: z.string().min(10, "Konsep minimal 10 karakter"),
    primaryColor: z.string().min(1, "Warna primer harus diisi"),
    secondaryColor: z.string().min(1, "Warna sekunder harus diisi"),
    tertiaryColor: z.string().optional(),
    description: minWords(
        25,
        "Materi / Brief minimal 25 kata agar instruksi lebih jelas"
    ),
    dimension: z.string().optional(),
});

export type DesignTicketFormValues = z.infer<typeof designTicketSchema>;
