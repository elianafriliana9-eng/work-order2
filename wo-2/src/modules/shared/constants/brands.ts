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

export type BrandOption = (typeof BRAND_OPTIONS)[number];

export const WORK_ORDER_CATEGORIES = {
    DESIGN: "Design",
    SOFTWARE_DEV: "Programming",
    ASSET_MANAGEMENT: "Asset",
} as const;

export type WorkOrderCategory =
    (typeof WORK_ORDER_CATEGORIES)[keyof typeof WORK_ORDER_CATEGORIES];

export const MODULE_METADATA = [
    {
        id: "design",
        category: WORK_ORDER_CATEGORIES.DESIGN,
        label: "Ticketing Design",
        shortLabel: "Design",
        description:
            "Permintaan desain grafis, banner, video display, katalog, materi promosi, dan kebutuhan visual brand.",
        newTicketHref: "/new-ticket/design",
        adminHref: "/admin/tickets?category=Design",
        teamHref: "/team/design",
        accent: "pink",
    },
    {
        id: "software-dev",
        category: WORK_ORDER_CATEGORIES.SOFTWARE_DEV,
        label: "Software Development",
        shortLabel: "Software Dev",
        description:
            "Laporan bug, pengembangan fitur baru, maintenance sistem/API, hingga pembangunan aplikasi internal baru.",
        newTicketHref: "/new-ticket/software-dev",
        adminHref: "/admin/it-dev",
        teamHref: "/admin/it-dev",
        accent: "blue",
    },
    {
        id: "asset-management",
        category: WORK_ORDER_CATEGORIES.ASSET_MANAGEMENT,
        label: "Manajemen Aset",
        shortLabel: "Manajemen Aset",
        description:
            "Pengajuan perangkat baru, permintaan perbaikan/penggantian aset IT, serta pengelolaan inventaris & BAST.",
        newTicketHref: "/new-ticket/asset",
        adminHref: "/admin/assets",
        teamHref: "/dashboard/asset",
        accent: "emerald",
    },
] as const;
