import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";

const DIGICARE_API_BASE_URL = (
  process.env.EXPO_PUBLIC_WEB_APP_URL || "https://digitalteamsrt.com"
).replace(/\/+$/, "");

const SOBAT_SSO_SCHEME_BASE = "sobathr://sso";
const SOBAT_SSO_REDIRECT_URI = "workorder://auth/sobat-callback";
const STATE_STORAGE_KEY = "digicare_sobat_sso_state";
const STATE_TTL_MS = 5 * 60 * 1000; // 5 minutes for user to finish consent in Sobat-HR

function generateNonce(length = 32): string {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function isSobatHrInstalled(): Promise<boolean> {
  try {
    return await Linking.canOpenURL(SOBAT_SSO_SCHEME_BASE);
  } catch {
    return false;
  }
}

export async function launchSobatHrSso(): Promise<{
  launched: boolean;
  reason?: "NOT_INSTALLED" | "ERROR";
  error?: string;
}> {
  try {
    const installed = await isSobatHrInstalled();
    if (!installed) {
      return { launched: false, reason: "NOT_INSTALLED" };
    }

    const state = generateNonce(32);
    await SecureStore.setItemAsync(
      STATE_STORAGE_KEY,
      JSON.stringify({ state, createdAt: Date.now() })
    );

    const params = new URLSearchParams({
      client_id: "digicare",
      redirect_uri: SOBAT_SSO_REDIRECT_URI,
      state,
    });

    const url = `${SOBAT_SSO_SCHEME_BASE}?${params.toString()}`;
    await Linking.openURL(url);
    return { launched: true };
  } catch (err: any) {
    return {
      launched: false,
      reason: "ERROR",
      error: err?.message || "Gagal membuka aplikasi Sobat-HR.",
    };
  }
}

export async function verifyAndConsumeSsoState(
  incomingState: string | null
): Promise<boolean> {
  try {
    const raw = await SecureStore.getItemAsync(STATE_STORAGE_KEY);
    await SecureStore.deleteItemAsync(STATE_STORAGE_KEY).catch(() => {});

    if (!raw || !incomingState) return false;
    const parsed = JSON.parse(raw) as { state?: string; createdAt?: number };
    if (!parsed.state || !parsed.createdAt) return false;
    if (Date.now() - parsed.createdAt > STATE_TTL_MS) return false;

    return parsed.state === incomingState;
  } catch {
    return false;
  }
}

export interface SobatSessionTokens {
  access_token: string;
  refresh_token: string;
}

async function postDigiCareAuth(
  endpoint: string,
  body: Record<string, unknown>
): Promise<{ data?: SobatSessionTokens; error?: string }> {
  try {
    const res = await fetch(`${DIGICARE_API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });

    const json = await res.json().catch(() => null);

    if (!res.ok) {
      return {
        error:
          json?.error ||
          json?.message ||
          `Gagal autentikasi Sobat-HR (HTTP ${res.status}).`,
      };
    }

    if (!json?.access_token || !json?.refresh_token) {
      return { error: "Token sesi DigiCare tidak valid." };
    }

    return {
      data: {
        access_token: json.access_token,
        refresh_token: json.refresh_token,
      },
    };
  } catch (err: any) {
    return {
      error:
        err?.message ||
        "Tidak dapat terhubung ke server DigiCare. Periksa koneksi internet Anda.",
    };
  }
}

export function exchangeSobatSsoCodeForSession(code: string) {
  return postDigiCareAuth("/api/auth/sobat-sso", { code });
}

export function loginWithSobatCredentials(email: string, password: string) {
  return postDigiCareAuth("/api/auth/sobat-login", {
    email: email.trim().toLowerCase(),
    password,
  });
}
