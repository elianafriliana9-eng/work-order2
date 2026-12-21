import { createClient } from "@supabase/supabase-js";

export type DigiCareUserRole =
  | "user"
  | "management"
  | "head_it"
  | "designer"
  | "it_dev"
  | "it_support";

export interface SobatUserPayload {
  sobat_user_id: number;
  employee_code?: string | null;
  full_name: string;
  email: string;
  phone?: string | null;
  avatar_url?: string | null;
  role?: string | null;
  role_display?: string | null;
  hierarchy_level?: number | null;
  division_name?: string | null;
  company_name?: string | null;
  outlet_name?: string | null;
  position?: string | null;
  track_type?: string | null;
  employment_status?: string | null;
  is_active: boolean;
}

export class SobatSsoError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "SSO_ERROR") {
    super(message);
    this.name = "SobatSsoError";
    this.status = status;
    this.code = code;
  }
}

const PROTECTED_IT_ROLES = new Set<string>([
  "head_it",
  "designer",
  "it_dev",
  "it_support",
]);

const MANAGEMENT_SOBAT_ROLES = new Set<string>([
  "direksi",
  "manager_hcm",
  "manager_divisi",
  "manager",
  "deputy_manager",
  "super_admin",
]);

export function mapSobatRoleToDigiCare(
  sobatRole?: string | null
): "management" | "user" {
  const normalized = (sobatRole || "").trim().toLowerCase();
  if (MANAGEMENT_SOBAT_ROLES.has(normalized)) {
    return "management";
  }
  return "user";
}

function getSobatConfig() {
  const baseUrl = (
    process.env.SOBAT_API_BASE_URL || "https://api.sobat-hr.com/api"
  ).replace(/\/+$/, "");
  const internalSecret = process.env.SOBAT_SSO_INTERNAL_SECRET;

  if (!internalSecret) {
    throw new SobatSsoError(
      "Konfigurasi SOBAT_SSO_INTERNAL_SECRET belum diatur di server DigiCare.",
      500,
      "MISSING_SSO_SECRET"
    );
  }

  return { baseUrl, internalSecret };
}

function getSupabaseClients() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://ropwebyycwvsvdrbgnpn.supabase.co";
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJvcHdlYnl5Y3d2c3ZkcmJnbnBuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIwMTMxNDYsImV4cCI6MjA4NzU4OTE0Nn0.5VjxWZIed4027LDggBLk63xujPPuXpxoSbva2pkI5V8";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceRoleKey) {
    throw new SobatSsoError(
      "Konfigurasi SUPABASE_SERVICE_ROLE_KEY belum diatur di server DigiCare.",
      500,
      "MISSING_SUPABASE_ADMIN"
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const supabaseAnon = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return { supabaseAdmin, supabaseAnon };
}

async function callSobatInternalEndpoint(
  path: string,
  body: Record<string, unknown>
): Promise<SobatUserPayload> {
  const { baseUrl, internalSecret } = getSobatConfig();

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Internal-Secret": internalSecret,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new SobatSsoError(
      "Tidak dapat terhubung ke server Sobat-HR. Silakan coba lagi.",
      502,
      "SOBAT_UNREACHABLE"
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload?.message ||
      (response.status === 401
        ? "Email atau password Sobat-HR tidak sesuai."
        : response.status === 403
          ? "Akun Sobat-HR Anda tidak aktif. Hubungi HRD."
          : response.status === 410
            ? "Sesi verifikasi habis, silakan ketuk Masuk dengan Sobat-HR lagi."
            : response.status === 429
              ? "Terlalu banyak percobaan login. Tunggu 1 menit."
              : "Verifikasi ke Sobat-HR gagal.");
    throw new SobatSsoError(message, response.status, payload?.code || "SOBAT_REJECTED");
  }

  const user = payload?.user as SobatUserPayload | undefined;
  if (!user || !user.email || !user.sobat_user_id) {
    throw new SobatSsoError(
      "Data profil dari Sobat-HR tidak lengkap.",
      502,
      "INVALID_SOBAT_PAYLOAD"
    );
  }

  if (user.is_active === false) {
    throw new SobatSsoError(
      "Akun Sobat-HR Anda tidak aktif. Hubungi HRD.",
      403,
      "ACCOUNT_INACTIVE"
    );
  }

  return user;
}

export async function exchangeSobatSsoCode(
  code: string
): Promise<SobatUserPayload> {
  return callSobatInternalEndpoint("/auth/sso/exchange", {
    code: code.trim(),
    client_id: "digicare",
  });
}

export async function verifySobatCredentials(
  email: string,
  password: string
): Promise<SobatUserPayload> {
  return callSobatInternalEndpoint("/auth/verify-external", {
    email: email.trim().toLowerCase(),
    password,
    client_id: "digicare",
  });
}

export async function upsertAndMintSupabaseSession(sobatUser: SobatUserPayload) {
  const { supabaseAdmin, supabaseAnon } = getSupabaseClients();
  const normalizedEmail = sobatUser.email.trim().toLowerCase();

  // 1. Check if a DigiCare profile is already linked to this sobat_user_id
  const { data: existingBySobat } = await supabaseAdmin
    .from("profiles")
    .select("id, role")
    .eq("sobat_user_id", sobatUser.sobat_user_id)
    .maybeSingle();

  if (existingBySobat?.id) {
    // Keep auth email synced if employee's email changed in Sobat-HR
    await supabaseAdmin.auth.admin
      .updateUserById(existingBySobat.id, {
        email: normalizedEmail,
        email_confirm: true,
        user_metadata: {
          full_name: sobatUser.full_name,
          sobat_user_id: sobatUser.sobat_user_id,
          employee_code: sobatUser.employee_code ?? null,
        },
      })
      .catch(() => {});
  }

  // 2. Generate a one-time magiclink token for the user (auto-creates if needed)
  let linkRes = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: normalizedEmail,
    options: {
      data: {
        full_name: sobatUser.full_name,
        sobat_user_id: sobatUser.sobat_user_id,
        employee_code: sobatUser.employee_code ?? null,
      },
    },
  });

  if (linkRes.error || !linkRes.data?.user || !linkRes.data?.properties?.hashed_token) {
    // Fallback: explicitly create auth user then generate magiclink
    await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      email_confirm: true,
      user_metadata: {
        full_name: sobatUser.full_name,
        sobat_user_id: sobatUser.sobat_user_id,
        employee_code: sobatUser.employee_code ?? null,
      },
    });

    linkRes = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: normalizedEmail,
    });
  }

  if (linkRes.error || !linkRes.data?.user || !linkRes.data?.properties?.hashed_token) {
    throw new SobatSsoError(
      linkRes.error?.message || "Gagal membuat sesi DigiCare.",
      500,
      "SESSION_LINK_FAILED"
    );
  }

  const userId = linkRes.data.user.id;
  const hashedToken = linkRes.data.properties.hashed_token;

  // 3. Determine role without ever overwriting internal IT roles
  const { data: existingProfile } = await supabaseAdmin
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .maybeSingle();

  const currentRole = existingProfile?.role as string | undefined;
  const resolvedRole: DigiCareUserRole =
    currentRole && PROTECTED_IT_ROLES.has(currentRole)
      ? (currentRole as DigiCareUserRole)
      : mapSobatRoleToDigiCare(sobatUser.role);

  // 4. Upsert non-sensitive HR profile fields into public.profiles
  const profileUpsert = {
    id: userId,
    full_name: sobatUser.full_name,
    role: resolvedRole,
    sobat_user_id: sobatUser.sobat_user_id,
    employee_code: sobatUser.employee_code ?? null,
    phone: sobatUser.phone ?? null,
    position: sobatUser.position ?? null,
    division: sobatUser.division_name ?? null,
    company_name: sobatUser.company_name ?? null,
    outlet_name: sobatUser.outlet_name ?? null,
    track_type: sobatUser.track_type ?? null,
    employment_status: sobatUser.employment_status ?? null,
    avatar_url: sobatUser.avatar_url ?? null,
    sobat_synced_at: new Date().toISOString(),
  };

  const { error: upsertErr } = await supabaseAdmin
    .from("profiles")
    .upsert(profileUpsert, { onConflict: "id" });

  if (upsertErr) {
    throw new SobatSsoError(
      `Gagal menyinkronkan profil DigiCare: ${upsertErr.message}`,
      500,
      "PROFILE_SYNC_FAILED"
    );
  }

  // 5. Exchange hashed_token for a real Supabase session (access_token + refresh_token)
  const { data: otpData, error: otpErr } = await supabaseAnon.auth.verifyOtp({
    token_hash: hashedToken,
    type: "magiclink",
  });

  if (otpErr || !otpData.session) {
    throw new SobatSsoError(
      otpErr?.message || "Gagal menerbitkan token sesi DigiCare.",
      500,
      "SESSION_MINT_FAILED"
    );
  }

  return {
    access_token: otpData.session.access_token,
    refresh_token: otpData.session.refresh_token,
    profile: profileUpsert,
  };
}
